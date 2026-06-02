import type {
  CriterionType,
  EvaluationType,
  SupportedModel,
} from "./types";

export const SUPPORTED_MODELS: SupportedModel[] = [
  { id: "gpt-5.5", provider: "openai", name: "GPT-5.5" },
  { id: "gpt-5", provider: "openai", name: "GPT-5" },
  { id: "gpt-5-mini", provider: "openai", name: "GPT-5 Mini" },
  { id: "gpt-4.1", provider: "openai", name: "GPT-4.1" },
  { id: "gpt-4.1-mini", provider: "openai", name: "GPT-4.1 Mini" },
  { id: "gpt-4.1-nano", provider: "openai", name: "GPT-4.1 Nano" },
  { id: "gpt-4o", provider: "openai", name: "GPT-4o" },
  { id: "gpt-4o-mini", provider: "openai", name: "GPT-4o Mini" },
  { id: "claude-opus-4-7", provider: "anthropic", name: "Claude Opus 4.7" },
  { id: "claude-sonnet-4-6", provider: "anthropic", name: "Claude Sonnet 4.6" },
  { id: "claude-sonnet-4-5", provider: "anthropic", name: "Claude Sonnet 4.5" },
  { id: "claude-haiku-4-5", provider: "anthropic", name: "Claude Haiku 4.5" },
  { id: "gemini-2.5-pro", provider: "gemini", name: "Gemini 2.5 Pro" },
  { id: "gemini-2.5-flash", provider: "gemini", name: "Gemini 2.5 Flash" },
  {
    id: "gemini-2.5-flash-lite",
    provider: "gemini",
    name: "Gemini 2.5 Flash-Lite",
  },
  { id: "gemini-3.1-flash-lite", provider: "gemini", name: "Gemini 3.1 Flash-Lite" },
];

export interface CriterionMeta {
  id: CriterionType;
  name: string;
  hint: string;
}

export const CRITERIA: CriterionMeta[] = [
  {
    id: "quality",
    name: "Quality",
    hint: "judge / similarity / rule pass-rate",
  },
  { id: "speed", name: "Speed", hint: "wall-clock latency · lower better" },
  { id: "cost", name: "Cost", hint: "USD per call · lower better" },
  {
    id: "token_usage",
    name: "Token usage",
    hint: "output tokens · lower better",
  },
];

export interface EvaluationTypeMeta {
  id: EvaluationType;
  hint: string;
  inputLabel: string;
  placeholder: string;
}

export const EVAL_TYPES: EvaluationTypeMeta[] = [
  {
    id: "plain_explanation",
    inputLabel: "description",
    hint: "describe what good output looks like in natural language",
    placeholder:
      "A 3-sentence summary that lists the key decisions and assigns owners…",
  },
  {
    id: "hard_output",
    inputLabel: "expectedOutput",
    hint: "exact expected output · similarity scored",
    placeholder: '{"vendor":"Acme","total":421.50,"due":"2026-06-12"}',
  },
  {
    id: "param_builder",
    inputLabel: "rules (JSON)",
    hint: "JSON rules schema · rule-based scoring",
    placeholder:
      '{\n  "required": ["vendor", "total"],\n  "types": {"total": "number"}\n}',
  },
];

export const DEFAULT_CRITERIA_WEIGHTS: Record<CriterionType, number> = {
  quality: 0.45,
  speed: 0.25,
  cost: 0.2,
  token_usage: 0.1,
};
