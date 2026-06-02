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

// Mirrors common-lib `EventMetadata` (base-event.ts) — same shape the gateway
// forwards over SSE and persists in the per-phase result metrics.
export interface EventMetadata {
  cost: number;
  executionTimeMs: number;
  tokenUsage: { input: number; output: number; cachedInput: number };
}

export interface PromptGeneratedEvent {
  runId: string;
  testId: string;
  promptId: string;
  generatedPrompt: string;
  model: string;
  evaluationModel?: string;
  metadata: EventMetadata;
}

export interface PromptEvaluatedEvent {
  runId: string;
  testId: string;
  promptId: string;
  evaluationModel?: string;
  /** 0..1 */
  quality: number;
  metadata: EventMetadata;
}

// SSE event `type` strings must match the gateway's SSE_EVENT_TYPE constants.
export type SseEvent =
  | { type: "prompt_generated"; data: PromptGeneratedEvent }
  | { type: "prompt_evaluated"; data: PromptEvaluatedEvent }
  | { type: "aggregation_started"; data: { runId: string } }
  | { type: "completed"; data: { runId: string } }
  | { type: "failed"; data: { runId: string; error?: string } };

export interface Candidate {
  promptId: string;
  model?: string;
  prompt?: string;
  /** The model's output when run with this prompt (from /result actual_output). */
  actualOutput?: string;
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

/** Mirrors gateway /optimization/:runId/status. */
export interface OptimizationStatusResponse {
  runId: string;
  status: OptimizationStatus;
  totalGeneratedPrompts: number;
  totalEvaluations: number;
  processedCount: number;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
}

// The prompt_results collection is persisted snake_case, and the gateway returns
// the raw documents from /optimization/:runId/result, so these mirror the wire
// format exactly (NOT the camelCase SSE EventMetadata).
export interface TokenUsageData {
  input: number;
  output: number;
  cached_input: number;
}

export interface CostMetricsData {
  token_usage: TokenUsageData;
  cost: number;
  execution_time_ms: number;
}

export interface PromptResultEntity {
  test_id: string;
  prompt_id: string;
  run_id: string;
  user_id: string;
  generated_prompt: string;
  evaluation_model?: string;
  actual_output?: string;
  quality?: number;
  score?: number;
  generation_metrics: CostMetricsData;
  run_metrics?: CostMetricsData;
  scoring_metrics?: CostMetricsData;
}

export interface OptimizationMetrics {
  totalCost: number;
  totalDurationMs: number;
  totalTokens?: number;
}

export interface RankingEntry {
  testId: string;
  evaluationModel?: string;
  score: number;
}

/** Mirrors gateway /optimization/:runId/result. */
export interface OptimizationResultResponse {
  runId: string;
  status: OptimizationStatus;
  bestTestId?: string;
  metrics?: OptimizationMetrics;
  prompts: PromptResultEntity[];
  pagination: Pagination;
}

/** Run summary returned by /optimization/runs. */
export interface RunSummary {
  runId: string;
  userId: string;
  status: OptimizationStatus;
  inputPrompt?: string;
  totalGeneratedPrompts: number;
  totalEvaluations: number;
  bestTestId?: string;
  metrics?: OptimizationMetrics;
  rankings?: RankingEntry[];
  /** Full run config the gateway persists — used to repopulate the locked form. */
  optimizationCriteria?: OptimizationCriterion[];
  evaluation: EvaluationConfig;
  /** ISO timestamp from Mongo `created_at`. */
  createdAt: string;
}

/** Mirrors gateway /optimization/runs. */
export interface ListRunsResponse {
  runs: RunSummary[];
  pagination: Pagination;
}

export interface ConsoleLine {
  id: number;
  ts: string;
  html: string;
}
