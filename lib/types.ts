// Types mirror prompt-optimizer/common-lib + optimization-gateway DTOs.
// Keep in sync when the gateway contracts change.

export type OptimizationStatus = "pending" | "completed" | "failed";

export type EvaluationType =
  | "plain_explanation"
  | "hard_output"
  | "param_builder";

export type CriterionType = "quality" | "speed" | "cost" | "token_usage";

export type AiProvider = "openai" | "anthropic" | "gemini";

export interface SupportedModel {
  id: string;
  provider: AiProvider;
  name: string;
}

export interface OptimizationCriterion {
  type: CriterionType;
  /** 0..1, all criteria's weights must sum to 1.0 */
  weight: number;
}

export interface EvaluationConfig {
  type: EvaluationType;
  description?: string;
  expectedOutput?: string;
  rules?: Record<string, unknown>;
}

export interface StartOptimizationDto {
  inputPrompt: string;
  totalPrompts: number;
  testsPerPrompt?: number;
  evaluationModels?: string[];
  optimizationCriteria: OptimizationCriterion[];
  evaluation: EvaluationConfig;
}

export interface StartOptimizationResponse {
  runId: string;
}

export interface EventMetadata {
  cost: number;
  durationMs: number;
  tokens: { input: number; output: number; cachedInput: number };
}

export interface PromptGeneratedEvent {
  promptId: string;
  generatedPrompt: string;
  model: string;
  evaluationModel?: string;
  metadata: EventMetadata;
}

export interface PromptEvaluatedEvent {
  promptId: string;
  /** 0..1 */
  quality: number;
  metadata: EventMetadata;
}

export interface OptimizationCompletedEvent {
  status: "completed" | "failed";
  error?: string;
}

export type SseEvent =
  | { type: "prompt.generated"; data: PromptGeneratedEvent }
  | { type: "prompt.evaluated"; data: PromptEvaluatedEvent }
  | { type: "aggregation.started"; data: Record<string, never> }
  | { type: "optimization.completed"; data: OptimizationCompletedEvent };

export interface Candidate {
  promptId: string;
  model?: string;
  prompt?: string;
  quality?: number;
  score?: number;
  cost: number;
  latency?: number;
  tokens?: number;
  winner?: boolean;
}

export interface RunCounters {
  generated: number;
  evaluated: number;
  cost: number;
}

export type RunStatus =
  | "idle"
  | "starting"
  | "streaming"
  | "ranking"
  | "completed"
  | "failed";

export interface ConsoleLine {
  id: number;
  ts: string;
  html: string;
}
