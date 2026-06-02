"use client";

import { useOptimization } from "@/lib/useOptimization";

import { ConfigPanel } from "./ConfigPanel";
import { OutputPanel } from "./OutputPanel";
import styles from "./optimizer.module.css";

export function OptimizerScreen() {
  const { form, setForm, run, start } = useOptimization();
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
