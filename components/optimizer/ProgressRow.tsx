"use client";

import styles from "./optimizer.module.css";

interface Props {
  /** 0..1 */
  value: number;
}

export function ProgressRow({ value }: Props) {
  const pct = Math.round(Math.min(100, Math.max(0, value * 100)));
  return (
    <div className={styles.progressRow}>
      <span className={styles.progressLbl}>progress</span>
      <div className={styles.progress}>
        <div className={styles.progressFill} style={{ width: `${pct}%` }} />
      </div>
      <span className={styles.progressPct}>{pct}%</span>
    </div>
  );
}
