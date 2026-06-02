"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback } from "react";

import { useOptimization } from "@/lib/useOptimization";

import { ConfigPanel } from "./ConfigPanel";
import { OutputPanel } from "./OutputPanel";
import styles from "./optimizer.module.css";

export function OptimizerScreen() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialRunId = searchParams.get("run");

  const syncRunIdToUrl = useCallback(
    (runId: string) => {
      const next = new URLSearchParams(searchParams.toString());
      next.set("run", runId);
      router.replace(`/app?${next.toString()}`, { scroll: false });
    },
    [router, searchParams],
  );

  const { form, setForm, run, start, reset } = useOptimization({
    initialRunId,
    onRunIdChange: syncRunIdToUrl,
  });

  // Once a run is started or opened by runId the config is frozen; "new run"
  // clears the run state and drops the ?run= param so the form is editable again.
  const startNew = useCallback(() => {
    reset();
    router.replace("/app", { scroll: false });
  }, [reset, router]);

  return (
    <div className={styles.app}>
      <ConfigPanel
        state={form}
        setState={setForm}
        status={run.status}
        onStart={() => void start()}
        onNewRun={startNew}
      />
      <OutputPanel
        status={run.status}
        runId={run.runId}
        counters={run.counters}
        candidates={run.candidates}
        console={run.console}
        totalExpected={run.totalExpected}
      />
    </div>
  );
}
