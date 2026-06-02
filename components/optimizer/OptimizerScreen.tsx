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

  const { form, setForm, run, start } = useOptimization({
    initialRunId,
    onRunIdChange: syncRunIdToUrl,
  });

  const running =
    run.status === "starting" ||
    run.status === "streaming" ||
    run.status === "ranking";

  return (
    <div className={styles.app}>
      <ConfigPanel
        state={form}
        setState={setForm}
        running={running}
        onStart={() => void start()}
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
