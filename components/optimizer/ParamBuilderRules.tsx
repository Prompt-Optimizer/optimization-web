"use client";

import { useRef } from "react";

import type { RuleBuilderState } from "@/lib/form";

import styles from "./optimizer.module.css";

interface Props {
  value: RuleBuilderState;
  onChange: (next: RuleBuilderState) => void;
}

type BuiltinKey = keyof Omit<RuleBuilderState, "custom">;

const upd = <K extends BuiltinKey>(
  state: RuleBuilderState,
  k: K,
  patch: Partial<RuleBuilderState[K]>,
): RuleBuilderState => ({ ...state, [k]: { ...state[k], ...patch } });

export function ParamBuilderRules({ value, onChange }: Props) {
  const nextId = useRef(0);

  const addCustom = () =>
    onChange({
      ...value,
      custom: [...value.custom, { id: nextId.current++, name: "", description: "" }],
    });

  const setCustom = (id: number, patch: Partial<{ name: string; description: string }>) =>
    onChange({
      ...value,
      custom: value.custom.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    });

  const removeCustom = (id: number) =>
    onChange({ ...value, custom: value.custom.filter((c) => c.id !== id) });

  return (
    <div className={styles.ruleBuilder}>
      <div className={styles.ruleSection}>
        <div className={styles.ruleSectionLabel}>built-in rules</div>

        {/* keywords */}
        <div className={styles.ruleRow}>
          <button
            type="button"
            className={`${styles.ruleToggle}${value.keywords.enabled ? ` ${styles.ruleToggleOn}` : ""}`}
            onClick={() => onChange(upd(value, "keywords", { enabled: !value.keywords.enabled }))}
          >
            <span className={styles.ruleToggleDot} />
            keywords
          </button>
          {value.keywords.enabled && (
            <div className={styles.ruleInput}>
              <input
                className="input"
                type="text"
                placeholder="word1, word2, word3"
                value={value.keywords.values}
                onChange={(e) => onChange(upd(value, "keywords", { values: e.target.value }))}
              />
              <span className="field__hint">strings that must appear in output (case-insensitive)</span>
            </div>
          )}
        </div>

        {/* bannedWords */}
        <div className={styles.ruleRow}>
          <button
            type="button"
            className={`${styles.ruleToggle}${value.bannedWords.enabled ? ` ${styles.ruleToggleOn}` : ""}`}
            onClick={() => onChange(upd(value, "bannedWords", { enabled: !value.bannedWords.enabled }))}
          >
            <span className={styles.ruleToggleDot} />
            banned words
          </button>
          {value.bannedWords.enabled && (
            <div className={styles.ruleInput}>
              <input
                className="input"
                type="text"
                placeholder="error, failed, sorry"
                value={value.bannedWords.values}
                onChange={(e) => onChange(upd(value, "bannedWords", { values: e.target.value }))}
              />
              <span className="field__hint">strings that must NOT appear in output</span>
            </div>
          )}
        </div>

        {/* minLength */}
        <div className={styles.ruleRow}>
          <button
            type="button"
            className={`${styles.ruleToggle}${value.minLength.enabled ? ` ${styles.ruleToggleOn}` : ""}`}
            onClick={() => onChange(upd(value, "minLength", { enabled: !value.minLength.enabled }))}
          >
            <span className={styles.ruleToggleDot} />
            min length
          </button>
          {value.minLength.enabled && (
            <div className={styles.ruleInput}>
              <input
                className="input"
                type="number"
                min={1}
                placeholder="100"
                value={value.minLength.value}
                onChange={(e) => onChange(upd(value, "minLength", { value: e.target.value }))}
                style={{ width: 120 }}
              />
              <span className="field__hint">minimum output length in characters</span>
            </div>
          )}
        </div>

        {/* maxLength */}
        <div className={styles.ruleRow}>
          <button
            type="button"
            className={`${styles.ruleToggle}${value.maxLength.enabled ? ` ${styles.ruleToggleOn}` : ""}`}
            onClick={() => onChange(upd(value, "maxLength", { enabled: !value.maxLength.enabled }))}
          >
            <span className={styles.ruleToggleDot} />
            max length
          </button>
          {value.maxLength.enabled && (
            <div className={styles.ruleInput}>
              <input
                className="input"
                type="number"
                min={1}
                placeholder="500"
                value={value.maxLength.value}
                onChange={(e) => onChange(upd(value, "maxLength", { value: e.target.value }))}
                style={{ width: 120 }}
              />
              <span className="field__hint">maximum output length in characters</span>
            </div>
          )}
        </div>
      </div>

      <div className={styles.ruleSection}>
        <div className={styles.ruleSectionLabel}>
          <span>custom llm-judged rules</span>
          <button type="button" className={styles.ruleAddBtn} onClick={addCustom}>
            + add rule
          </button>
        </div>

        {value.custom.length === 0 && (
          <p className={styles.ruleEmpty}>
            Add a named rule and describe what passing looks like — the judge LLM scores each candidate per rule.
          </p>
        )}

        {value.custom.map((c) => (
          <div key={c.id} className={styles.customRule}>
            <input
              className="input"
              placeholder="rule name"
              value={c.name}
              onChange={(e) => setCustom(c.id, { name: e.target.value })}
              style={{ flex: "0 0 130px" }}
            />
            <input
              className="input"
              placeholder="describe what good output looks like for this rule"
              value={c.description}
              onChange={(e) => setCustom(c.id, { description: e.target.value })}
            />
            <button
              type="button"
              className={styles.ruleRemoveBtn}
              onClick={() => removeCustom(c.id)}
              aria-label="remove rule"
            >
              ×
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
