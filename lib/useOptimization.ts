"use client";

import { useCallback, useEffect, useReducer, useRef, useState } from "react";

import { getResult, getStatus, sseUrl, startOptimization } from "./api";
import { DEFAULT_FORM_STATE, buildStartDto, type FormState } from "./form";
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
      const { type, data } = action.evt;
      if (type === "prompt.generated") {
        const prev =
          state.candidates[data.promptId] || { promptId: data.promptId, cost: 0 };
        const cand: Candidate = {
          ...prev,
          model: data.model,
          prompt: data.generatedPrompt,
          latency: data.metadata?.durationMs,
          cost: (prev.cost || 0) + (data.metadata?.cost || 0),
          tokens: data.metadata?.tokens
            ? data.metadata.tokens.input + data.metadata.tokens.output
            : prev.tokens,
        };
        return {
          ...state,
          candidates: { ...state.candidates, [data.promptId]: cand },
          counters: {
            generated: state.counters.generated + 1,
            evaluated: state.counters.evaluated,
            cost: state.counters.cost + (data.metadata?.cost || 0),
          },
        };
      }
      if (type === "prompt.evaluated") {
        const prev =
          state.candidates[data.promptId] || { promptId: data.promptId, cost: 0 };
        return {
          ...state,
          candidates: {
            ...state.candidates,
            [data.promptId]: {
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
      if (type === "aggregation.started") {
        return { ...state, status: "ranking" };
      }
      if (type === "optimization.completed") {
        return {
          ...state,
          status: data.status === "completed" ? "completed" : "failed",
          error: data.error ?? null,
        };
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
  hydrate: (runId: string) => Promise<void>;
  hydrating: boolean;
}

interface Options {
  /** When set, the hook hydrates this runId on first render. */
  initialRunId?: string | null;
  /** Called when the runId becomes available (used to sync URL). */
  onRunIdChange?: (runId: string) => void;
}

const phaseCost = (m?: { cost: number }): number => m?.cost ?? 0;
const phaseDuration = (m?: { executionTimeMs: number }): number =>
  m?.executionTimeMs ?? 0;

const candidateFromResult = (
  p: PromptResultEntity,
  bestPromptId: string | undefined,
): Candidate => {
  const tokens =
    (p.generationMetrics?.tokenUsage?.input ?? 0) +
    (p.generationMetrics?.tokenUsage?.output ?? 0) +
    (p.runMetrics?.tokenUsage?.input ?? 0) +
    (p.runMetrics?.tokenUsage?.output ?? 0) +
    (p.scoringMetrics?.tokenUsage?.input ?? 0) +
    (p.scoringMetrics?.tokenUsage?.output ?? 0);
  const cost =
    phaseCost(p.generationMetrics) +
    phaseCost(p.runMetrics) +
    phaseCost(p.scoringMetrics);
  const latency =
    phaseDuration(p.generationMetrics) +
    phaseDuration(p.runMetrics) +
    phaseDuration(p.scoringMetrics);
  return {
    promptId: p.promptId,
    model: p.evaluationModel,
    prompt: p.generatedPrompt,
    quality: p.quality,
    score: p.score ?? p.quality,
    cost,
    latency,
    tokens: tokens || undefined,
    winner: p.promptId === bestPromptId,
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
    candidates[p.promptId] = candidateFromResult(p, r.bestPromptId);
    if (p.generatedPrompt) generated++;
    if (typeof p.score === "number" || typeof p.quality === "number") evaluated++;
    cost += candidates[p.promptId].cost;
  }
  return {
    candidates,
    counters: { generated, evaluated, cost },
    totalExpected: s.totalEvaluations || s.totalGeneratedPrompts,
    status: computeRunStatus(s),
  };
};

export function useOptimization(options: Options = {}): UseOptimization {
  const [form, setForm] = useState<FormState>(DEFAULT_FORM_STATE);
  const [run, dispatch] = useReducer(reducer, initial);
  const [hydrating, setHydrating] = useState(false);

  const unsubRef = useRef<(() => void) | null>(null);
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

  const subscribeLive = useCallback(
    (runId: string, dto?: StartOptimizationDto) => {
      const url = sseUrl(runId);
      let started = false;
      let usedSim = false;

      const handleEvent = (e: SseEvent) => {
        started = true;
        dispatch({ kind: "event", evt: e });
      };

      try {
        const es = new EventSource(url, { withCredentials: true });
        es.onmessage = (m) => {
          try {
            const parsed = JSON.parse(m.data) as SseEvent;
            handleEvent(parsed);
          } catch {
            /* ignore malformed */
          }
        };
        es.onerror = () => {
          es.close();
          if (started || usedSim || !dto) return;
          usedSim = true;
          log(
            '<span class="text-warn">! sse failed — falling back to simulated stream</span>',
          );
          unsubRef.current = simulateRun(dto, handleEvent);
        };
        unsubRef.current = () => es.close();

        if (dto) {
          // If nothing has come through, assume gateway is down and simulate.
          setTimeout(() => {
            if (!started && !usedSim) {
              usedSim = true;
              log(
                '<span class="text-warn">! no events received — simulating</span>',
              );
              try {
                es.close();
              } catch {}
              unsubRef.current = simulateRun(dto, handleEvent);
            }
          }, 800);
        }
      } catch {
        if (dto) {
          log(
            '<span class="text-warn">! EventSource unavailable — simulating</span>',
          );
          unsubRef.current = simulateRun(dto, handleEvent);
        }
      }
    },
    [log],
  );

  const hydrate = useCallback(
    async (runId: string) => {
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
    [log, subscribeLive],
  );

  const start = useCallback(async () => {
    const { dto, errors } = buildStartDto(form);
    if (errors.length) {
      log(`<span class="text-err">✗ ${errors.join(", ")}</span>`);
      return;
    }
    const totalExpected =
      (dto.totalPrompts || 8) *
      Math.max(1, (dto.evaluationModels || []).length || 1);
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
    if (id) void hydrate(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => () => unsubRef.current?.(), []);

  return { form, setForm, run, start, reset, hydrate, hydrating };
}
