"use client";

import type { Candidate } from "@/lib/types";

import styles from "./optimizer.module.css";

interface Props {
  candidate: Candidate;
}

export function CandidateCard({ candidate: c }: Props) {
  // promptId may be "abc123__gpt-4o" from candidateKey — show only the short hash
  const shortId = c.promptId.split("__")[0].slice(0, 8);

  return (
    <div className={`${styles.cand}${c.winner ? ` ${styles.candWinner}` : ""}`}>
      {/* left: model + short id */}
      <div className={styles.candLeft}>
        <span className={styles.candModel}>
          {c.model ?? "—"}
          {c.winner && <span className={styles.candCrown}>★</span>}
        </span>
        <span className={styles.candId}>{shortId}</span>
      </div>

      {/* center: prompt preview */}
      <div className={styles.candPrompt}>
        {c.prompt ?? (
          <>
            <span className={styles.candSkeleton} style={{ display: "block", width: "90%", marginBottom: 4 }} />
            <span className={styles.candSkeleton} style={{ display: "block", width: "60%" }} />
          </>
        )}
      </div>

      {/* right: metrics + score */}
      <div className={styles.candRight}>
        <div className={styles.candMetrics}>
          <Metric label="quality" value={c.quality != null ? c.quality.toFixed(2) : "—"} />
          <Metric label="cost"    value={c.cost ? `$${c.cost.toFixed(4)}` : "—"} />
          <Metric label="ms"      value={c.latency ? String(Math.round(c.latency)) : "—"} />
          <Metric label="tokens"  value={c.tokens ? String(c.tokens) : "—"} />
        </div>
        <div className={styles.candScore}>
          {c.score != null ? c.score.toFixed(3) : "—"}
        </div>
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
