"use client";

import { EVAL_TYPES } from "@/lib/constants";
import type { EvaluationDraft } from "@/lib/form";
import type { EvaluationType } from "@/lib/types";

import { Group } from "./Group";
import { ParamBuilderRules } from "./ParamBuilderRules";

interface Props {
  value: EvaluationDraft;
  onChange: (next: EvaluationDraft) => void;
}

export function EvaluationConfig({ value, onChange }: Props) {
  const meta = EVAL_TYPES.find((t) => t.id === value.type)!;

  return (
    <Group index="02" title="evaluation type">
      <div className="seg" style={{ marginBottom: 12 }}>
        {EVAL_TYPES.map((t) => (
          <button
            key={t.id}
            type="button"
            className={t.id === value.type ? "is-active" : ""}
            onClick={() => onChange({ ...value, type: t.id as EvaluationType })}
          >
            {t.id}
          </button>
        ))}
      </div>

      {value.type === "param_builder" ? (
        <ParamBuilderRules
          value={value.rulesBuilder}
          onChange={(rb) => onChange({ ...value, rulesBuilder: rb })}
        />
      ) : (
        <div className="field">
          <label className="field__label">{meta.inputLabel}</label>
          <textarea
            className="textarea"
            rows={3}
            value={value.type === "plain_explanation" ? value.description : value.expectedOutput}
            placeholder={meta.placeholder}
            onChange={(e) =>
              onChange({
                ...value,
                ...(value.type === "plain_explanation"
                  ? { description: e.target.value }
                  : { expectedOutput: e.target.value }),
              })
            }
          />
          <span className="field__hint">{meta.hint}</span>
        </div>
      )}
    </Group>
  );
}
