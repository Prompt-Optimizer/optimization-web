"use client";

import type { FormState } from "@/lib/form";

import { CriteriaWeights } from "./CriteriaWeights";
import { EvaluationConfig } from "./EvaluationConfig";
import { ModelPicker } from "./ModelPicker";
import { PromptInput } from "./PromptInput";
import { SubmitCard } from "./SubmitCard";
import { VariantsSlider } from "./VariantsSlider";
import styles from "./optimizer.module.css";

interface Props {
  state: FormState;
  setState: React.Dispatch<React.SetStateAction<FormState>>;
  onStart: () => void;
  running: boolean;
}

export function ConfigPanel({ state, setState, onStart, running }: Props) {
  const runCount = state.evaluationModels.length || state.testsPerPrompt || 1;
  const totalEvaluations = state.totalPrompts * Math.max(1, runCount);
  const estCost = totalEvaluations * 0.008;
  const estTimeSec = Math.max(2, Math.round(totalEvaluations * 0.4));

  return (
    <div className={`${styles.pane} ${styles.paneForm}`}>
      <h2>New optimization run</h2>
      <p className={styles.paneFormSub}>
        Configure, submit, watch it race itself.
      </p>

      {/* 01 */}
      <PromptInput
        value={state.inputPrompt}
        onChange={(v) => setState((s) => ({ ...s, inputPrompt: v }))}
      />
      {/* 02 */}
      <EvaluationConfig
        value={state.evaluation}
        onChange={(v) => setState((s) => ({ ...s, evaluation: v }))}
      />
      {/* 03 */}
      <VariantsSlider
        value={state.totalPrompts}
        onChange={(v) => setState((s) => ({ ...s, totalPrompts: v }))}
      />
      {/* 04 */}
      <CriteriaWeights
        value={state.criteria}
        onChange={(v) => setState((s) => ({ ...s, criteria: v }))}
      />
      {/* 05 */}
      <ModelPicker
        models={state.evaluationModels}
        onModelsChange={(v) =>
          setState((s) => ({ ...s, evaluationModels: v }))
        }
        testsPerPrompt={state.testsPerPrompt}
        onTestsChange={(v) =>
          setState((s) => ({ ...s, testsPerPrompt: v }))
        }
      />
      <SubmitCard
        totalEvaluations={totalEvaluations}
        estCost={estCost}
        estTimeSec={estTimeSec}
        running={running}
        disabled={running}
        onClick={onStart}
      />
    </div>
  );
}
