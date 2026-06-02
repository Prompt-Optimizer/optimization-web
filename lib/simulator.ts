// Synthetic SSE stream so the UI can be demoed without the gateway running.
// Emits prompt.generated → prompt.evaluated → optimization.completed events
// with believable timings and metrics.

import type { SseEvent, StartOptimizationDto } from "./types";

type Handler = (e: SseEvent) => void;

export const simulateRun = (
  dto: StartOptimizationDto,
  onEvent: Handler,
): (() => void) => {
  const total = dto.totalPrompts || 6;
  const evalModels =
    dto.evaluationModels && dto.evaluationModels.length
      ? dto.evaluationModels
      : ["gpt-4.1-mini", "claude-haiku-4-5", "gemini-2.5-flash"];

  let cancelled = false;
  const tick = (cb: () => void) =>
    setTimeout(cb, 400 + Math.random() * 600);

  const variants = Array.from({ length: total }, (_, i) => {
    const m = evalModels[i % evalModels.length];
    return {
      promptId: `p_${(i + 1).toString().padStart(2, "0")}`,
      generatedPrompt:
        "You are a careful, terse assistant. " +
        (i % 2 ? "Return JSON only. " : "Explain in plain English. ") +
        "Given: {input}, produce: {output}.",
      model: m,
      evaluationModel: m,
    };
  });

  const fire: Handler = (e) => {
    if (!cancelled) onEvent(e);
  };

  let idx = 0;
  const tickGen = () => {
    if (cancelled) return;
    if (idx >= variants.length) return scheduleEvals();
    const v = variants[idx++];
    fire({
      type: "prompt.generated",
      data: {
        promptId: v.promptId,
        generatedPrompt: v.generatedPrompt,
        model: v.model,
        evaluationModel: v.evaluationModel,
        metadata: {
          cost: +(Math.random() * 0.003 + 0.0004).toFixed(5),
          durationMs: Math.floor(140 + Math.random() * 380),
          tokens: {
            input: 120 + Math.floor(Math.random() * 80),
            output: 80 + Math.floor(Math.random() * 60),
            cachedInput: 0,
          },
        },
      },
    });
    tick(tickGen);
  };

  const scheduleEvals = () => {
    let evalIdx = 0;
    const order = variants.slice().sort(() => Math.random() - 0.5);
    const tickEval = () => {
      if (cancelled) return;
      if (evalIdx >= order.length) return complete();
      const v = order[evalIdx++];
      fire({
        type: "prompt.evaluated",
        data: {
          promptId: v.promptId,
          quality: +(0.6 + Math.random() * 0.39).toFixed(3),
          metadata: {
            cost: +(Math.random() * 0.004 + 0.0002).toFixed(5),
            durationMs: Math.floor(180 + Math.random() * 600),
            tokens: {
              input: 200 + Math.floor(Math.random() * 200),
              output: 90 + Math.floor(Math.random() * 120),
              cachedInput: 0,
            },
          },
        },
      });
      tick(tickEval);
    };
    tick(tickEval);
  };

  const complete = () => {
    if (cancelled) return;
    fire({ type: "aggregation.started", data: {} });
    setTimeout(() => {
      if (cancelled) return;
      fire({
        type: "optimization.completed",
        data: { status: "completed" },
      });
    }, 700);
  };

  tick(tickGen);
  return () => {
    cancelled = true;
  };
}
