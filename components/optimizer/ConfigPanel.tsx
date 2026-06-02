"use client";

import type { FormState } from "@/lib/form";
import type { RunStatus } from "@/lib/types";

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
  status: RunStatus;
  onStart: () => void;
  onNewRun: () => void;
}

const LOCK_STATUS_LABEL: Partial<Record<RunStatus, string>> = {
  starting: "starting…",
  streaming: "running…",
  ranking: "ranking…",
  completed: "completed",
  failed: "failed",
};

export function ConfigPanel({
  state,
  setState,
  status,
  onStart,
  onNewRun,
}: Props) {
  // Any non-idle state means a run is attached — freeze the config and surface
  // it read-only, plus a way to start a fresh run.
  const locked = status !== "idle";
  const running =
    status === "starting" || status === "streaming" || status === "ranking";

  const runCount = state.evaluationModels.length || state.testsPerPrompt || 1;
  const totalEvaluations = state.totalPrompts * Math.max(1, runCount);
  const estCost = totalEvaluations * 0.008;
  const estTimeSec = Math.max(2, Math.round(totalEvaluations * 0.4));

  return (
    <div className={`${styles.pane} ${styles.paneForm}`}>
      <h2>{locked ? "Optimization config" : "New optimization run"}</h2>
      <p className={styles.paneFormSub}>
        {locked
          ? "What this run is optimizing — locked. Start a new run to edit."
          : "Configure, submit, watch it race itself."}
      </p>

      {locked && (
        <div className={styles.lockBanner}>
          <span className={styles.lockBannerTag}>🔒 locked</span>
          <span className={styles.lockBannerStatus}>
            {LOCK_STATUS_LABEL[status] ?? status}
          </span>
        </div>
      )}

      <fieldset
        className={`${styles.fields}${locked ? ` ${styles.fieldsLocked}` : ""}`}
        disabled={locked}
      >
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
          onTestsChange={(v) => setState((s) => ({ ...s, testsPerPrompt: v }))}
        />
        {!locked && (
          <SubmitCard
            totalEvaluations={totalEvaluations}
            estCost={estCost}
            estTimeSec={estTimeSec}
            running={running}
            disabled={running}
            onClick={onStart}
          />
        )}
      </fieldset>

      {locked && (
        <button
          type="button"
          className={styles.newRunBtn}
          onClick={onNewRun}
        >
          + new optimization
        </button>
      )}
    </div>
  );
}
