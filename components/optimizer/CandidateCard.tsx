"use client";

import type { Candidate } from "@/lib/types";

import styles from "./optimizer.module.css";

interface Props {
  candidate: Candidate;
}

export function CandidateCard({ candidate: c }: Props) {
  return (
    <div className={`${styles.cand}${c.winner ? ` ${styles.candWinner}` : ""}`}>
      {c.score != null && (
        <div className={styles.candScore}>{c.score.toFixed(3)}</div>
      )}

      <div className={styles.candHead}>
        <span className={styles.candId}>{c.promptId}</span>
        {c.winner && <span className={styles.candCrown}>★ winner</span>}
      </div>

      <div className={styles.candModel}>{c.model ?? "—"}</div>

      <div className={styles.candPrompt}>
        {c.prompt ?? (
          <span
            className={styles.candSkeleton}
            style={{ display: "block", width: "75%" }}
          />
        )}
      </div>

      <div className={styles.candMetrics}>
        <Metric
          label="quality"
          value={c.quality != null ? c.quality.toFixed(2) : "—"}
        />
        <Metric label="latency" value={c.latency ? `${c.latency}ms` : "—"} />
        <Metric label="cost" value={c.cost ? `$${c.cost.toFixed(4)}` : "—"} />
        <Metric label="tokens" value={c.tokens ? String(c.tokens) : "—"} />
      </div>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className={styles.candMetric}>
      <div className="v">{value}</div>
      <div className="l">{label}</div>
    </div>
  );
}
