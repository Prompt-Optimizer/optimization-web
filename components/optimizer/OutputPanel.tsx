"use client";

import type {
  Candidate,
  ConsoleLine,
  RunCounters,
  RunStatus,
} from "@/lib/types";

import { CandidateGrid } from "./CandidateGrid";
import { LiveConsole } from "./LiveConsole";
import { ProgressRow } from "./ProgressRow";
import { StatusBar } from "./StatusBar";
import styles from "./optimizer.module.css";

interface Props {
  status: RunStatus;
  runId: string | null;
  counters: RunCounters;
  candidates: Record<string, Candidate>;
  console: ConsoleLine[];
  totalExpected: number;
}

export function OutputPanel({
  status,
  runId,
  counters,
  candidates,
  console: lines,
  totalExpected,
}: Props) {
  const progress =
    status === "completed"
      ? 1
      : Math.min(
          0.99,
          (counters.generated + counters.evaluated) /
            Math.max(1, totalExpected * 2),
        );

  return (
    <section className={styles.paneOut}>
      <StatusBar status={status} runId={runId} counters={counters} />
      <ProgressRow value={progress} />
      <CandidateGrid candidates={candidates} />
      <LiveConsole lines={lines} />
    </section>
  );
}
