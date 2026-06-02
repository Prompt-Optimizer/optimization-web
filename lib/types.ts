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

export interface TokenUsageData {
  input: number;
  output: number;
  cachedInput: number;
}

export interface CostMetricsData {
  tokenUsage: TokenUsageData;
  cost: number;
  executionTimeMs: number;
}

export interface PromptResultEntity {
  promptId: string;
  runId: string;
  userId: string;
  generatedPrompt: string;
  evaluationModel?: string;
  actualOutput?: string;
  quality?: number;
  score?: number;
  generationMetrics: CostMetricsData;
  runMetrics?: CostMetricsData;
  scoringMetrics?: CostMetricsData;
}

export interface OptimizationMetrics {
  totalCost: number;
  totalDurationMs: number;
  totalTokens?: number;
}

export interface RankingEntry {
  promptId: string;
  score: number;
}

/** Mirrors gateway /optimization/:runId/result. */
export interface OptimizationResultResponse {
  runId: string;
  status: OptimizationStatus;
  bestPromptId?: string;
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
  bestPromptId?: string;
  metrics?: OptimizationMetrics;
  rankings?: RankingEntry[];
  evaluation: { type: EvaluationType };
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
