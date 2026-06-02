"use client";

import type { RunCounters, RunStatus } from "@/lib/types";

import styles from "./optimizer.module.css";

interface Props {
  status: RunStatus;
  runId: string | null;
  counters: RunCounters;
}

const STATUS_COLOR: Record<RunStatus, string> = {
  idle: "var(--text-faint)",
  starting: "var(--warn)",
  streaming: "var(--accent)",
  ranking: "var(--accent)",
  completed: "var(--ok)",
  failed: "var(--err)",
};

export function StatusBar({ status, runId, counters }: Props) {
  return (
    <div className={styles.statusBar}>
      <span className="chip">
        <span
          className="chip__dot"
          style={{ color: STATUS_COLOR[status] }}
        />
        {status}
      </span>
      <span className="dim" style={{ fontSize: 12 }}>
        run id <span className="accent">{runId ?? "—"}</span>
      </span>
      <div className={styles.statusBarGrow} />
      <div className={styles.statusBarChips}>
        <span className="chip">{counters.generated} generated</span>
        <span className="chip">{counters.evaluated} evaluated</span>
        <span className="chip">${counters.cost.toFixed(4)}</span>
      </div>
    </div>
  );
}
