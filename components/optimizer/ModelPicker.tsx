"use client";

import { useEffect, useState } from "react";

import { SUPPORTED_MODELS } from "@/lib/constants";

import { Group } from "./Group";
import styles from "./optimizer.module.css";

interface ModelEntry {
  id: string;
  provider: string;
}

interface Props {
  models: string[];
  onModelsChange: (next: string[]) => void;
  testsPerPrompt: number | null;
  onTestsChange: (n: number | null) => void;
}

export function ModelPicker({ models, onModelsChange, testsPerPrompt, onTestsChange }: Props) {
  const [availableModels, setAvailableModels] = useState<ModelEntry[]>(SUPPORTED_MODELS);

  useEffect(() => {
    fetch("/api/optimization/models")
      .then((r) => r.json())
      .then((data: ModelEntry[]) => { if (Array.isArray(data) && data.length > 0) setAvailableModels(data); })
      .catch(() => {});
  }, []);

  const modelsActive = models.length > 0;
  const countActive = testsPerPrompt !== null && testsPerPrompt > 0;
  const sliderVal = testsPerPrompt ?? 0;

  const toggleModel = (id: string) => {
    onModelsChange(
      models.includes(id) ? models.filter((v) => v !== id) : [...models, id],
    );
  };

  const handleCountChange = (raw: number) => {
    onTestsChange(raw === 0 ? null : raw);
  };

  return (
    <Group
      index="05"
      title={
        <>
          runner models
          <span className={styles.infoIcon} style={{ marginLeft: 6 }}>
            ?
            <span className={styles.tooltip}>
              Choose which models evaluate each prompt variant, or set a count and let the backend pick randomly. Selecting models disables the count field, and vice versa.
            </span>
          </span>
        </>
      }
    >
      <div className={countActive ? styles.runnerDisabled : undefined}>
        <div className={styles.runnerSectionLabel}>by model</div>
        <div className={styles.pillRow}>
          {availableModels.map((m) => {
            const on = models.includes(m.id);
            return (
              <button
                key={m.id}
                type="button"
                className={`${styles.pillToggle}${on ? ` ${styles.pillToggleOn}` : ""}`}
                onClick={() => toggleModel(m.id)}
              >
                <span className={styles.prov}>{m.provider}</span>
                {m.id}
              </button>
            );
          })}
        </div>
      </div>

      <div className={styles.runnerDivider}>or</div>

      <div className={modelsActive ? styles.runnerDisabled : undefined}>
        <div className={styles.runnerSectionLabel}>
          by test count
          <span className={styles.infoIcon} style={{ marginLeft: 6 }}>
            ?
            <span className={styles.tooltip}>
              Run each variant N times with a randomly selected model. Use this when you don&apos;t care which model runs — just how many times.
            </span>
          </span>
        </div>
        <div className={styles.testCountVal}>
          {countActive ? sliderVal : "—"}
        </div>
        <input
          type="range"
          className="slider"
          min={0}
          max={10}
          value={sliderVal}
          onChange={(e) => handleCountChange(+e.target.value)}
        />
        <div
          className="faint"
          style={{ display: "flex", justifyContent: "space-between", fontSize: 11, marginTop: 6 }}
        >
          <span>0</span>
          <span>10</span>
        </div>
      </div>
    </Group>
  );
}
