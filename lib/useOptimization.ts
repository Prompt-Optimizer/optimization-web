"use client";

import { useCallback, useEffect, useReducer, useRef, useState } from "react";

import { sseUrl, startOptimization } from "./api";
import { DEFAULT_FORM_STATE, buildStartDto, type FormState } from "./form";
import { simulateRun } from "./simulator";
import type {
  Candidate,
  ConsoleLine,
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
  | { kind: "markWinner"; promptId: string };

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
}

export function useOptimization(): UseOptimization {
  const [form, setForm] = useState<FormState>(DEFAULT_FORM_STATE);
  const [run, dispatch] = useReducer(reducer, initial);

  const unsubRef = useRef<(() => void) | null>(null);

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

  const subscribe = useCallback(
    (runId: string, dto: StartOptimizationDto) => {
      const url = sseUrl(runId);
      let started = false;
      let usedSim = false;

      const handleEvent = (e: SseEvent) => {
        started = true;
        dispatch({ kind: "event", evt: e });
      };

      try {
        const es = new EventSource(url);
        es.onmessage = (m) => {
          try {
            const parsed = JSON.parse(m.data) as SseEvent;
            handleEvent(parsed);
          } catch {
            // ignore malformed
          }
        };
        es.onerror = () => {
          es.close();
          if (started || usedSim) return;
          usedSim = true;
          log(
            '<span class="text-warn">! sse failed — falling back to simulated stream</span>',
          );
          unsubRef.current = simulateRun(dto, handleEvent);
        };
        unsubRef.current = () => es.close();

        // If nothing has come through in 800ms, assume the gateway is down
        // and start the simulator so the UI still demonstrates the flow.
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
      } catch {
        log(
          '<span class="text-warn">! EventSource unavailable — simulating</span>',
        );
        unsubRef.current = simulateRun(dto, handleEvent);
      }
    },
    [log],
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
    log(
      `<span class="text-fg">run.start</span> <span class="text-accent">"${runId}"</span> · variants=<span class="text-yellow">${dto.totalPrompts}</span> models=<span class="text-yellow">${(dto.evaluationModels || []).length || dto.testsPerPrompt || 0}</span>`,
    );
    dispatch({ kind: "status", status: "streaming" });

    subscribe(runId, dto);
  }, [form, log, subscribe]);

  useEffect(() => () => unsubRef.current?.(), []);

  return { form, setForm, run, start, reset };
}
