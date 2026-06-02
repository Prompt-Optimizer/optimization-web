import { DEFAULT_CRITERIA_WEIGHTS } from "./constants";
import type {
  CriterionType,
  EvaluationConfig,
  EvaluationType,
  RunSummary,
  StartOptimizationDto,
} from "./types";

export interface CriterionDraft {
  type: CriterionType;
  weight: number;
}

export interface RuleBuilderState {
  keywords: { enabled: boolean; values: string };
  bannedWords: { enabled: boolean; values: string };
  minLength: { enabled: boolean; value: string };
  maxLength: { enabled: boolean; value: string };
  custom: Array<{ id: number; name: string; description: string }>;
}

export const EMPTY_RULE_BUILDER: RuleBuilderState = {
  keywords: { enabled: false, values: "" },
  bannedWords: { enabled: false, values: "" },
  minLength: { enabled: false, value: "" },
  maxLength: { enabled: false, value: "" },
  custom: [],
};

export interface EvaluationDraft {
  type: EvaluationType;
  description: string;
  expectedOutput: string;
  rulesBuilder: RuleBuilderState;
}

export interface FormState {
  inputPrompt: string;
  totalPrompts: number;
  evaluationModels: string[];
  testsPerPrompt: number | null;
  criteria: CriterionDraft[];
  evaluation: EvaluationDraft;
}

export const DEFAULT_FORM_STATE: FormState = {
  inputPrompt: "",
  totalPrompts: 8,
  evaluationModels: [],
  testsPerPrompt: null,
  criteria: (Object.keys(DEFAULT_CRITERIA_WEIGHTS) as CriterionType[]).map(
    (id) => ({ type: id, weight: DEFAULT_CRITERIA_WEIGHTS[id] }),
  ),
  evaluation: {
    type: "plain_explanation",
    description: "",
    expectedOutput: "",
    rulesBuilder: EMPTY_RULE_BUILDER,
  },
};

export interface BuildResult {
  dto: StartOptimizationDto;
  errors: string[];
}

export const buildStartDto = (state: FormState): BuildResult => {
  const errors: string[] = [];

  if (state.inputPrompt.trim().length < 20) {
    errors.push("inputPrompt must be at least 20 chars");
  }

  const sum = state.criteria.reduce((a, c) => a + c.weight, 0);
  if (Math.abs(sum - 1) > 0.001) {
    errors.push(`criteria weights must sum to 1.0 (now ${sum.toFixed(3)})`);
  }

  const evalCfg: EvaluationConfig = { type: state.evaluation.type };
  if (state.evaluation.type === "plain_explanation") {
    if (!state.evaluation.description.trim()) {
      errors.push("evaluation.description required");
    }
    evalCfg.description = state.evaluation.description;
  } else if (state.evaluation.type === "hard_output") {
    if (!state.evaluation.expectedOutput.trim()) {
      errors.push("evaluation.expectedOutput required");
    }
    evalCfg.expectedOutput = state.evaluation.expectedOutput;
  } else {
    const rb = state.evaluation.rulesBuilder;
    const rules: Record<string, unknown> = {};
    if (rb.keywords.enabled && rb.keywords.values.trim()) {
      rules.keywords = rb.keywords.values.split(",").map((s) => s.trim()).filter(Boolean);
    }
    if (rb.bannedWords.enabled && rb.bannedWords.values.trim()) {
      rules.bannedWords = rb.bannedWords.values.split(",").map((s) => s.trim()).filter(Boolean);
    }
    if (rb.minLength.enabled && rb.minLength.value.trim()) {
      const n = Number(rb.minLength.value);
      if (!isNaN(n)) rules.minLength = n;
    }
    if (rb.maxLength.enabled && rb.maxLength.value.trim()) {
      const n = Number(rb.maxLength.value);
      if (!isNaN(n)) rules.maxLength = n;
    }
    for (const c of rb.custom) {
      if (c.name.trim()) rules[c.name.trim()] = c.description.trim();
    }
    if (Object.keys(rules).length === 0) {
      errors.push("param_builder requires at least one rule");
    }
    evalCfg.rules = rules;
  }

  const dto: StartOptimizationDto = {
    inputPrompt: state.inputPrompt,
    totalPrompts: state.totalPrompts,
    optimizationCriteria: state.criteria
      .filter((c) => c.weight > 0)
      .map((c) => ({ type: c.type, weight: +c.weight.toFixed(4) })),
    evaluation: evalCfg,
  };

  if (state.evaluationModels.length > 0) {
    dto.evaluationModels = state.evaluationModels;
  } else if (state.testsPerPrompt && state.testsPerPrompt > 0) {
    dto.testsPerPrompt = state.testsPerPrompt;
  }

  return { dto, errors };
};

// Reverse of buildStartDto's rule packing: turn a persisted `evaluation.rules`
// object back into the builder UI state so a loaded run shows its real rules.
const ruleBuilderFromRules = (
  rules?: Record<string, unknown>,
): RuleBuilderState => {
  if (!rules) return EMPTY_RULE_BUILDER;
  const asList = (v: unknown): string =>
    Array.isArray(v) ? v.map(String).join(", ") : "";
  const known = new Set(["keywords", "bannedWords", "minLength", "maxLength"]);
  const custom: Array<{ id: number; name: string; description: string }> = [];
  let id = 0;
  for (const [k, v] of Object.entries(rules)) {
    if (known.has(k)) continue;
    custom.push({
      id: id++,
      name: k,
      description: typeof v === "string" ? v : String(v),
    });
  }
  const minL = rules.minLength;
  const maxL = rules.maxLength;
  return {
    keywords: {
      enabled: Array.isArray(rules.keywords),
      values: asList(rules.keywords),
    },
    bannedWords: {
      enabled: Array.isArray(rules.bannedWords),
      values: asList(rules.bannedWords),
    },
    minLength: {
      enabled: typeof minL === "number",
      value: typeof minL === "number" ? String(minL) : "",
    },
    maxLength: {
      enabled: typeof maxL === "number",
      value: typeof maxL === "number" ? String(maxL) : "",
    },
    custom,
  };
};

/**
 * Rebuilds editable form state from a persisted run summary, so opening a run by
 * runId shows what was optimized on the left.
 *
 * The entity doesn't store evaluationModels/testsPerPrompt directly, but we can
 * derive them: rankings carry evaluationModel per entry → extract the unique set.
 * If rankings have no model info, fall back to dividing totalEvaluations by
 * totalGeneratedPrompts to get the effective testsPerPrompt count.
 */
export const formFromRun = (run: RunSummary): FormState => {
  const criteria =
    run.optimizationCriteria && run.optimizationCriteria.length > 0
      ? run.optimizationCriteria.map((c) => ({ type: c.type, weight: c.weight }))
      : DEFAULT_FORM_STATE.criteria;
  const ev = run.evaluation;

  // Derive model config from ranking entries (each stores evaluationModel).
  const rankingModels = (run.rankings ?? [])
    .map((r) => r.evaluationModel)
    .filter((m): m is string => typeof m === "string" && m.length > 0);
  const evaluationModels = [...new Set(rankingModels)];

  // If rankings carried no model info, compute effective test count from totals.
  const testsPerPrompt =
    evaluationModels.length === 0 && run.totalGeneratedPrompts > 0
      ? Math.max(1, Math.round(run.totalEvaluations / run.totalGeneratedPrompts))
      : null;

  return {
    inputPrompt: run.inputPrompt ?? "",
    totalPrompts: run.totalGeneratedPrompts || DEFAULT_FORM_STATE.totalPrompts,
    evaluationModels,
    testsPerPrompt,
    criteria,
    evaluation: {
      type: ev?.type ?? "plain_explanation",
      description: ev?.description ?? "",
      expectedOutput: ev?.expectedOutput ?? "",
      rulesBuilder: ruleBuilderFromRules(ev?.rules),
    },
  };
};

export const normalizeWeights = (criteria: CriterionDraft[]): CriterionDraft[] => {
  const sum = criteria.reduce((a, c) => a + c.weight, 0) || 1;
  return criteria.map((c) => ({
    ...c,
    weight: +(c.weight / sum).toFixed(4),
  }));
};
