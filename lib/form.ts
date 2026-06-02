import { DEFAULT_CRITERIA_WEIGHTS } from "./constants";
import type {
  CriterionType,
  EvaluationConfig,
  EvaluationType,
  StartOptimizationDto,
} from "./types";

export interface CriterionDraft {
  type: CriterionType;
  weight: number;
}

export interface EvaluationDraft {
  type: EvaluationType;
  description: string;
  expectedOutput: string;
  rulesRaw: string;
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
  inputPrompt:
    "Given a customer support email, classify it into one of {billing, account, technical, refund, other} and explain why in one sentence.",
  totalPrompts: 8,
  evaluationModels: ["gpt-4.1-mini", "claude-haiku-4-5", "gemini-2.5-flash"],
  testsPerPrompt: null,
  criteria: (Object.keys(DEFAULT_CRITERIA_WEIGHTS) as CriterionType[]).map(
    (id) => ({ type: id, weight: DEFAULT_CRITERIA_WEIGHTS[id] }),
  ),
  evaluation: {
    type: "plain_explanation",
    description:
      "A short, decisive label followed by a one-sentence justification grounded in the email text.",
    expectedOutput: "",
    rulesRaw: '{\n  "required": ["label", "reason"]\n}',
  },
};

export interface BuildResult {
  dto: StartOptimizationDto;
  errors: string[];
}

/**
 * Mirrors StartOptimizationDto validation from optimization-gateway:
 *  - inputPrompt min 20 chars
 *  - weights must sum to 1.0
 *  - evaluation payload depends on type
 *  - evaluationModels XOR testsPerPrompt
 */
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
    try {
      evalCfg.rules = JSON.parse(state.evaluation.rulesRaw || "{}");
    } catch {
      errors.push("evaluation.rules must be valid JSON");
    }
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
}

export const normalizeWeights = (criteria: CriterionDraft[]): CriterionDraft[] => {
  const sum = criteria.reduce((a, c) => a + c.weight, 0) || 1;
  return criteria.map((c) => ({
    ...c,
    weight: +(c.weight / sum).toFixed(4),
  }));
}
