"use client";

import { useCallback, useEffect, useReducer, useRef, useState } from "react";

import { getResult, getStatus, listRuns, sseUrl, startOptimization } from "./api";
import {
  DEFAULT_FORM_STATE,
  buildStartDto,
  formFromRun,
  type FormState,
} from "./form";
import { simulateRun } from "./simulator";
import type {
  Candidate,
  ConsoleLine,
  OptimizationResultResponse,
  OptimizationStatusResponse,
  PromptResultEntity,
  RunCounters,
  RunStatus,
  SseEvent,
  StartOptimizationDto,
} from "./types";

interface RunState {
  status: RunStatus;
  runId: string | null;
  candidates: Record<string, Candidate>;
  counters: RunCounters;
  console: ConsoleLine[];
  totalExpected: number;
  error: string | null;
}

type Action =
  | { kind: "reset"; totalExpected: number }
  | { kind: "status"; status: RunStatus }
  | { kind: "runId"; runId: string }
  | { kind: "event"; evt: SseEvent }
  | { kind: "log"; line: ConsoleLine }
  | { kind: "error"; error: string }
  | { kind: "markWinner"; promptId: string }
  | {
      kind: "hydrate";
      runId: string;
      status: RunStatus;
      counters: RunCounters;
      candidates: Record<string, Candidate>;
      totalExpected: number;
      error: string | null;
    };

let nextLineId = 0;

const reducer = (state: RunState, action: Action): RunState => {
  switch (action.kind) {
    case "reset":
      return {
        status: "idle",
        runId: null,
        candidates: {},
        counters: { generated: 0, evaluated: 0, cost: 0 },
        console: [],
        totalExpected: action.totalExpected,
        error: null,
      };
    case "status":
      return { ...state, status: action.status };
    case "runId":
      return { ...state, runId: action.runId };
    case "error":
      return { ...state, error: action.error, status: "failed" };
    case "log":
      return { ...state, console: [...state.console, action.line] };
    case "hydrate":
      return {
        ...state,
        runId: action.runId,
        status: action.status,
        counters: action.counters,
        candidates: action.candidates,
        totalExpected: action.totalExpected,
        error: action.error,
      };
    case "markWinner": {
      const c = state.candidates[action.promptId];
      if (!c) return state;
      return {
        ...state,
        candidates: {
          ...state.candidates,
          [action.promptId]: { ...c, winner: true },
        },
      };
    }
    case "event": {
      const evt = action.evt;
      if (evt.type === "prompt_generated") {
        const { data } = evt;
        const prev =
          state.candidates[data.testId] || { promptId: data.testId, cost: 0 };
        const cand: Candidate = {
          ...prev,
          model: data.evaluationModel ?? data.model,
          prompt: data.generatedPrompt,
          latency: data.metadata?.executionTimeMs,
          cost: (prev.cost || 0) + (data.metadata?.cost || 0),
          tokens: data.metadata?.tokenUsage
            ? data.metadata.tokenUsage.input + data.metadata.tokenUsage.output
            : prev.tokens,
        };
        return {
          ...state,
          candidates: { ...state.candidates, [data.testId]: cand },
          counters: {
            generated: state.counters.generated + 1,
            evaluated: state.counters.evaluated,
            cost: state.counters.cost + (data.metadata?.cost || 0),
          },
        };
      }
      if (evt.type === "prompt_evaluated") {
        const { data } = evt;
        const prev =
          state.candidates[data.testId] || { promptId: data.testId, cost: 0 };
        return {
          ...state,
          candidates: {
            ...state.candidates,
            [data.testId]: {
              ...prev,
              quality: data.quality,
              score: data.quality,
              cost: (prev.cost || 0) + (data.metadata?.cost || 0),
            },
          },
          counters: {
            generated: state.counters.generated,
            evaluated: state.counters.evaluated + 1,
            cost: state.counters.cost + (data.metadata?.cost || 0),
          },
        };
      }
      if (evt.type === "aggregation_started") {
        return { ...state, status: "ranking" };
      }
      if (evt.type === "completed") {
        return { ...state, status: "completed", error: null };
      }
      if (evt.type === "failed") {
        return { ...state, status: "failed", error: evt.data.error ?? null };
      }
      return state;
    }
  }
}

const initial: RunState = {
  status: "idle",
  runId: null,
  candidates: {},
  counters: { generated: 0, evaluated: 0, cost: 0 },
  console: [],
  totalExpected: 0,
  error: null,
};

export interface UseOptimization {
  form: FormState;
  setForm: React.Dispatch<React.SetStateAction<FormState>>;
  run: RunState;
  start: () => Promise<void>;
  reset: () => void;
  /** Loads status + result for an existing runId and re-subscribes to SSE if it's still running. */
  hydrate: (runId: string, opts?: { restoreForm?: boolean }) => Promise<void>;
  hydrating: boolean;
}

interface Options {
  /** When set, the hook hydrates this runId on first render. */
  initialRunId?: string | null;
  /** Called when the runId becomes available (used to sync URL). */
  onRunIdChange?: (runId: string) => void;
}

const phaseCost = (m?: { cost: number }): number => m?.cost ?? 0;
const phaseDuration = (m?: { execution_time_ms: number }): number =>
  m?.execution_time_ms ?? 0;

const candidateFromResult = (
  p: PromptResultEntity,
): Candidate => {
  const tokens =
    (p.generation_metrics?.token_usage?.input ?? 0) +
    (p.generation_metrics?.token_usage?.output ?? 0) +
    (p.run_metrics?.token_usage?.input ?? 0) +
    (p.run_metrics?.token_usage?.output ?? 0) +
    (p.scoring_metrics?.token_usage?.input ?? 0) +
    (p.scoring_metrics?.token_usage?.output ?? 0);
  const cost =
    phaseCost(p.generation_metrics) +
    phaseCost(p.run_metrics) +
    phaseCost(p.scoring_metrics);
  const latency =
    phaseDuration(p.generation_metrics) +
    phaseDuration(p.run_metrics) +
    phaseDuration(p.scoring_metrics);
  return {
    promptId: p.test_id,
    model: p.evaluation_model,
    prompt: p.generated_prompt,
    actualOutput: p.actual_output,
    quality: p.quality,
    score: p.score ?? p.quality,
    cost,
    latency,
    tokens: tokens || undefined,
  };
};

const computeRunStatus = (
  s: OptimizationStatusResponse,
): RunStatus => {
  if (s.status === "completed") return "completed";
  if (s.status === "failed") return "failed";
  return s.processedCount > 0 ? "streaming" : "starting";
};

const fromHydration = (
  s: OptimizationStatusResponse,
  r: OptimizationResultResponse,
): {
  candidates: Record<string, Candidate>;
  counters: RunCounters;
  totalExpected: number;
  status: RunStatus;
} => {
  const candidates: Record<string, Candidate> = {};
  let cost = 0;
  let generated = 0;
  let evaluated = 0;
  for (const p of r.prompts) {
    candidates[p.test_id] = candidateFromResult(p);
    if (p.generated_prompt) generated++;
    if (typeof p.score === "number" || typeof p.quality === "number") evaluated++;
    cost += candidates[p.test_id].cost;
  }
  return {
    candidates,
    counters: { generated, evaluated, cost },
    // total events = generation events + evaluation events
    totalExpected: (s.totalGeneratedPrompts || 0) + (s.totalEvaluations || s.totalGeneratedPrompts || 0),
    status: computeRunStatus(s),
  };
};

export function useOptimization(options: Options = {}): UseOptimization {
  const [form, setForm] = useState<FormState>(DEFAULT_FORM_STATE);
  const [run, dispatch] = useReducer(reducer, initial);
  const [hydrating, setHydrating] = useState(false);

  const unsubRef = useRef<(() => void) | null>(null);
  const hydrateRef = useRef<
    ((id: string, opts?: { restoreForm?: boolean }) => Promise<void>) | null
  >(null);
  const onRunIdChangeRef = useRef(options.onRunIdChange);
  onRunIdChangeRef.current = options.onRunIdChange;

  const log = useCallback((html: string) => {
    dispatch({
      kind: "log",
      line: {
        id: nextLineId++,
        ts: new Date().toLocaleTimeString("en-GB"),
        html,
      },
    });
  }, []);

  const reset = useCallback(() => {
    if (unsubRef.current) {
      unsubRef.current();
      unsubRef.current = null;
    }
    dispatch({ kind: "reset", totalExpected: 0 });
  }, []);

  useEffect(() => {
    if (run.status !== "completed") return;
    const winner = Object.values(run.candidates).sort(
      (a, b) => (b.score || 0) - (a.score || 0),
    )[0];
    if (winner) dispatch({ kind: "markWinner", promptId: winner.promptId });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run.status]);

  const logEvent = useCallback(
    (e: SseEvent) => {
      switch (e.type) {
        case "prompt_generated":
          log(
            `<span class="text-fg">prompt.generated</span> <span class="text-accent">${e.data.promptId}</span> · <span class="text-yellow">${e.data.model}</span>`,
          );
          break;
        case "prompt_evaluated":
          log(
            `<span class="text-fg">prompt.evaluated</span> <span class="text-accent">${e.data.promptId}</span> · quality=<span class="text-yellow">${
              typeof e.data.quality === "number" ? e.data.quality.toFixed(3) : e.data.quality
            }</span>`,
          );
          break;
        case "aggregation_started":
          log(
            '<span class="text-fg">aggregation.started</span> · ranking candidates…',
          );
          break;
        case "completed":
          log('<span class="text-ok">✓ optimization.completed</span>');
          break;
        case "failed":
          log(
            `<span class="text-err">✗ optimization.failed</span> ${e.data.error ?? ""}`,
          );
          break;
      }
    },
    [log],
  );

  const subscribeLive = useCallback(
    (runId: string, dto?: StartOptimizationDto) => {
      const url = sseUrl(runId);
      let opened = false;
      let done = false;
      let usedSim = false;
      let es: EventSource | null = null;

      const handleEvent = (e: SseEvent) => {
        logEvent(e);
        dispatch({ kind: "event", evt: e });
        if (e.type === "completed" || e.type === "failed") {
          done = true;
          es?.close();
          // Pull the authoritative final ranking (mcdm score + bestTestId)
          // that the aggregator persisted before emitting `completed`.
          // Skip for the simulator — its runId isn't real.
          if (e.type === "completed" && !usedSim) {
            void hydrateRef.current?.(runId);
          }
        }
      };

      const fallbackToSim = (reason: string) => {
        if (usedSim || done || !dto) return;
        usedSim = true;
        es?.close();
        log(`<span class="text-warn">! ${reason} — simulating</span>`);
        unsubRef.current = simulateRun(dto, runId, handleEvent);
      };

      try {
        es = new EventSource(url, { withCredentials: true });
      } catch {
        fallbackToSim("EventSource unavailable");
        return;
      }

      es.onopen = () => {
        opened = true;
        log(
          `<span class="text-fg">sse.connected</span> <span class="text-accent">"${runId}"</span>`,
        );
      };
      es.onmessage = (m) => {
        try {
          handleEvent(JSON.parse(m.data) as SseEvent);
        } catch {
          /* ignore malformed */
        }
      };
      es.onerror = () => {
        if (done) {
          // Run finished — backend closed the stream. Stop the EventSource so
          // the browser doesn't keep reconnecting after completion.
          es?.close();
          return;
        }
        // A transient drop on an open connection: the browser retries on its own.
        // A never-opened connection: fall back to the simulator.
        if (opened) return;
        fallbackToSim("sse connection failed");
      };

      unsubRef.current = () => es?.close();

      // Safety net: if the stream never opens at all, simulate (demo fallback).
      // A healthy pipeline fires `onopen` within ~1s, so this never fires then.
      if (dto) {
        setTimeout(() => {
          if (!opened && !usedSim && !done) fallbackToSim("no sse connection");
        }, 6000);
      }
    },
    [log, logEvent],
  );

  const hydrate = useCallback(
    async (runId: string, opts?: { restoreForm?: boolean }) => {
      setHydrating(true);
      try {
        if (unsubRef.current) {
          unsubRef.current();
          unsubRef.current = null;
        }
        const [s, r] = await Promise.all([getStatus(runId), getResult(runId, 1, 200)]);
        const hydrated = fromHydration(s, r);
        dispatch({
          kind: "hydrate",
          runId,
          status: hydrated.status,
          candidates: hydrated.candidates,
          counters: hydrated.counters,
          totalExpected: hydrated.totalExpected,
          error: null,
        });
        log(
          `<span class="text-fg">run.restore</span> <span class="text-accent">"${runId}"</span> · processed=<span class="text-yellow">${s.processedCount}</span>/<span class="text-yellow">${s.totalEvaluations}</span>`,
        );
        // When opened directly by runId (not the live start flow), repopulate the
        // left panel from the persisted config so it shows what's being optimized.
        // Best-effort: the config only lives on the user's runs list.
        if (opts?.restoreForm) {
          try {
            const { runs } = await listRuns(1, 100);
            const found = runs.find((x) => x.runId === runId);
            if (found) setForm(formFromRun(found));
          } catch {
            /* config restore is best-effort — the run still loads without it */
          }
        }
        if (s.status === "pending") {
          subscribeLive(runId);
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : "hydrate failed";
        log(`<span class="text-err">✗ ${msg}</span>`);
        dispatch({ kind: "error", error: msg });
      } finally {
        setHydrating(false);
      }
    },
    [log, subscribeLive, setForm],
  );
  hydrateRef.current = hydrate;

  const start = useCallback(async () => {
    const { dto, errors } = buildStartDto(form);
    if (errors.length) {
      log(`<span class="text-err">✗ ${errors.join(", ")}</span>`);
      return;
    }
    const totalPrompts = dto.totalPrompts || 8;
    // generation fires once per unique prompt; evaluation fires once per
    // prompt × model — so total events = prompts + prompts × modelsCount.
    const modelsCount = Math.max(
      1,
      (dto.evaluationModels?.length ?? 0) || (dto.testsPerPrompt ?? 1),
    );
    const totalExpected = totalPrompts * (1 + modelsCount);
    dispatch({ kind: "reset", totalExpected });
    dispatch({ kind: "status", status: "starting" });

    let runId: string;
    try {
      const r = await startOptimization(dto);
      runId = r.runId;
    } catch {
      runId = "0f3c-" + Math.random().toString(16).slice(2, 6);
      log(
        '<span class="text-warn">! gateway unreachable — running simulated stream</span>',
      );
    }
    dispatch({ kind: "runId", runId });
    onRunIdChangeRef.current?.(runId);
    log(
      `<span class="text-fg">run.start</span> <span class="text-accent">"${runId}"</span> · variants=<span class="text-yellow">${dto.totalPrompts}</span> models=<span class="text-yellow">${(dto.evaluationModels || []).length || dto.testsPerPrompt || 0}</span>`,
    );
    dispatch({ kind: "status", status: "streaming" });

    subscribeLive(runId, dto);
  }, [form, log, subscribeLive]);

  // Hydrate from initialRunId on mount.
  const initialRunIdRef = useRef(options.initialRunId);
  useEffect(() => {
    const id = initialRunIdRef.current;
    if (id) void hydrate(id, { restoreForm: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => () => unsubRef.current?.(), []);

  return { form, setForm, run, start, reset, hydrate, hydrating };
}
