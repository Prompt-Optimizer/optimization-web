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
  const totalEvaluations =
    state.totalPrompts * Math.max(1, state.evaluationModels.length);
  const estCost = totalEvaluations * 0.008;
  const estTimeSec = Math.max(2, Math.round(totalEvaluations * 0.4));

  return (
    <div className={`${styles.pane} ${styles.paneForm}`}>
      <h2>New optimization run</h2>
      <p className={styles.paneFormSub}>
        Configure, submit, watch it race itself.
      </p>

      <PromptInput
        value={state.inputPrompt}
        onChange={(v) => setState((s) => ({ ...s, inputPrompt: v }))}
      />
      <EvaluationConfig
        value={state.evaluation}
        onChange={(v) => setState((s) => ({ ...s, evaluation: v }))}
      />
      <CriteriaWeights
        value={state.criteria}
        onChange={(v) => setState((s) => ({ ...s, criteria: v }))}
      />
      <ModelPicker
        value={state.evaluationModels}
        onChange={(v) => setState((s) => ({ ...s, evaluationModels: v }))}
      />
      <VariantsSlider
        value={state.totalPrompts}
        onChange={(v) => setState((s) => ({ ...s, totalPrompts: v }))}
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
