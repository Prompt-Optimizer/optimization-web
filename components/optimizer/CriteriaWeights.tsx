"use client";

import { CRITERIA } from "@/lib/constants";
import { type CriterionDraft, normalizeWeights } from "@/lib/form";
import type { CriterionType } from "@/lib/types";

import { Group } from "./Group";
import styles from "./optimizer.module.css";

interface Props {
  value: CriterionDraft[];
  onChange: (next: CriterionDraft[]) => void;
}

const PRESETS: Array<{ label: string; weights: Record<CriterionType, number> }> = [
  { label: "quality", weights: { quality: 0.70, speed: 0.15, cost: 0.10, token_usage: 0.05 } },
  { label: "speed",   weights: { quality: 0.35, speed: 0.45, cost: 0.15, token_usage: 0.05 } },
  { label: "cost",    weights: { quality: 0.35, speed: 0.15, cost: 0.45, token_usage: 0.05 } },
];

export function CriteriaWeights({ value, onChange }: Props) {
  const sum = value.reduce((a, c) => a + c.weight, 0);
  const isOk = Math.abs(sum - 1) < 0.001;

  const applyPreset = (weights: Record<CriterionType, number>) =>
    onChange(value.map((c) => ({ ...c, weight: weights[c.type] ?? 0 })));

  const update = (i: number, weight: number) =>
    onChange(value.map((c, idx) => (idx === i ? { ...c, weight } : c)));

  return (
    <Group
      index="04"
      title="criteria · weights"
      meta={
        <span style={{ color: isOk ? "var(--accent)" : "var(--err)" }}>
          Σ {sum.toFixed(3)}
        </span>
      }
    >
      <div className={styles.presetRow}>
        {PRESETS.map((p) => (
          <button
            key={p.label}
            type="button"
            className={styles.presetBtn}
            onClick={() => applyPreset(p.weights)}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div>
        {value.map((c, i) => {
          const meta = CRITERIA.find((m) => m.id === c.type)!;
          return (
            <div key={c.type} className={styles.criterion}>
              <div>
                <div className={styles.criterionHead}>
                  <span className={styles.criterionName}>{meta.name}</span>
                </div>
                <div className={styles.criterionHint}>{meta.hint}</div>
                <input
                  type="range"
                  className="slider"
                  style={{ marginTop: 6 }}
                  min={0}
                  max={1}
                  step={0.05}
                  value={c.weight}
                  onChange={(e) => update(i, +e.target.value)}
                />
              </div>
              <div className={styles.criterionVal}>{c.weight.toFixed(2)}</div>
            </div>
          );
        })}
      </div>

      {!isOk && (
        <p className={styles.weightWarn}>
          weights sum to {sum.toFixed(3)} —{" "}
          <button
            type="button"
            onClick={() => onChange(normalizeWeights(value))}
            style={{
              background: "transparent",
              border: 0,
              color: "inherit",
              textDecoration: "underline dashed",
              cursor: "pointer",
              padding: 0,
              font: "inherit",
            }}
          >
            normalize
          </button>
        </p>
      )}
    </Group>
  );
}
