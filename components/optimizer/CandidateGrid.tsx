"use client";

import { useMemo } from "react";

import type { Candidate } from "@/lib/types";

import { CandidateCard } from "./CandidateCard";
import styles from "./optimizer.module.css";

interface Props {
  candidates: Record<string, Candidate>;
}

export function CandidateGrid({ candidates }: Props) {
  const sorted = useMemo(() => {
    return Object.values(candidates).sort((a, b) => {
      if (a.winner !== b.winner) return a.winner ? -1 : 1;
      const sa = a.score ?? -1;
      const sb = b.score ?? -1;
      if (sa !== sb) return sb - sa;
      return a.promptId.localeCompare(b.promptId);
    });
  }, [candidates]);

  if (!sorted.length) {
    return (
      <div className={styles.emptyState}>
        No candidates yet. Configure on the left, then press start.
      </div>
    );
  }

  return (
    <div className={styles.candidates}>
      {sorted.map((c) => (
        <CandidateCard key={c.promptId} candidate={c} />
      ))}
    </div>
  );
}
