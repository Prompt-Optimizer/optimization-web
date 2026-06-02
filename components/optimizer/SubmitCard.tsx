"use client";

import styles from "./optimizer.module.css";

interface Props {
  totalEvaluations: number;
  estCost: number;
  estTimeSec: number;
  disabled?: boolean;
  running?: boolean;
  onClick: () => void;
}

export function SubmitCard({
  totalEvaluations,
  estCost,
  estTimeSec,
  disabled,
  running,
  onClick,
}: Props) {
  return (
    <div className={styles.submit}>
      <div className={styles.submitMeta}>
        <b>{totalEvaluations}</b> evaluations · <b>~${estCost.toFixed(2)}</b>{" "}
        est · <b>~{estTimeSec}s</b>
      </div>
      <button
        type="button"
        className="btn btn--primary"
        disabled={disabled}
        onClick={onClick}
      >
        {running ? "running…" : "start →"}
      </button>
    </div>
  );
}
