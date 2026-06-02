"use client";

import { CRITERIA } from "@/lib/constants";
import { type CriterionDraft, normalizeWeights } from "@/lib/form";

import { Group } from "./Group";
import styles from "./optimizer.module.css";

interface Props {
  value: CriterionDraft[];
  onChange: (next: CriterionDraft[]) => void;
}

export function CriteriaWeights({ value, onChange }: Props) {
  const sum = value.reduce((a, c) => a + c.weight, 0);
  const isOk = Math.abs(sum - 1) < 0.001;

  const update = (i: number, weight: number) => {
    onChange(value.map((c, idx) => (idx === i ? { ...c, weight } : c)));
  };

  return (
    <Group
      index="03"
      title="criteria · weights"
      meta={
        <span style={{ color: isOk ? "var(--accent)" : "var(--err)" }}>
          Σ {sum.toFixed(3)}
        </span>
      }
    >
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
