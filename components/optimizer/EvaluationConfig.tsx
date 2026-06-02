"use client";

import { EVAL_TYPES } from "@/lib/constants";
import type { EvaluationDraft } from "@/lib/form";
import type { EvaluationType } from "@/lib/types";

import { Group } from "./Group";

interface Props {
  value: EvaluationDraft;
  onChange: (next: EvaluationDraft) => void;
}

export function EvaluationConfig({ value, onChange }: Props) {
  const meta = EVAL_TYPES.find((t) => t.id === value.type)!;

  const text =
    value.type === "plain_explanation"
      ? value.description
      : value.type === "hard_output"
        ? value.expectedOutput
        : value.rulesRaw;

  const updateText = (next: string) => {
    if (value.type === "plain_explanation")
      onChange({ ...value, description: next });
    else if (value.type === "hard_output")
      onChange({ ...value, expectedOutput: next });
    else onChange({ ...value, rulesRaw: next });
  };

  return (
    <Group index="02" title="evaluation type">
      <div className="seg" style={{ marginBottom: 12 }}>
        {EVAL_TYPES.map((t) => (
          <button
            key={t.id}
            type="button"
            className={t.id === value.type ? "is-active" : ""}
            onClick={() =>
              onChange({ ...value, type: t.id as EvaluationType })
            }
          >
            {t.id}
          </button>
        ))}
      </div>

      <div className="field">
        <label className="field__label">{meta.inputLabel}</label>
        <textarea
          className="textarea"
          rows={3}
          value={text}
          placeholder={meta.placeholder}
          onChange={(e) => updateText(e.target.value)}
        />
        <span className="field__hint">{meta.hint}</span>
      </div>
    </Group>
  );
}
