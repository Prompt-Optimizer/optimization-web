"use client";

import { SUPPORTED_MODELS } from "@/lib/constants";

import { Group } from "./Group";
import styles from "./optimizer.module.css";

interface Props {
  value: string[];
  onChange: (next: string[]) => void;
}

export function ModelPicker({ value, onChange }: Props) {
  const toggle = (id: string) => {
    onChange(
      value.includes(id) ? value.filter((v) => v !== id) : [...value, id],
    );
  };

  return (
    <Group
      index="04"
      title="evaluation models"
      meta={`${value.length} selected`}
    >
      <div className={styles.pillRow}>
        {SUPPORTED_MODELS.map((m) => {
          const on = value.includes(m.id);
          return (
            <button
              key={m.id}
              type="button"
              className={`${styles.pillToggle}${on ? ` ${styles.pillToggleOn}` : ""}`}
              onClick={() => toggle(m.id)}
            >
              <span className="prov">{m.provider}</span>
              {m.id}
            </button>
          );
        })}
      </div>
    </Group>
  );
}
