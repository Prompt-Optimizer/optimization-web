import type {
  ListRunsResponse,
  OptimizationResultResponse,
  OptimizationStatusResponse,
  StartOptimizationDto,
  StartOptimizationResponse,
} from "./types";

const defaultInit: RequestInit = {
  credentials: "include",
  cache: "no-store",
};

const json = async <T>(res: Response, what: string): Promise<T> => {
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`${what} failed: ${res.status} ${text}`);
  }
  return (await res.json()) as T;
};

/**
 * POST /optimization/start
 * Returns the runId the client uses to subscribe to SSE and poll status.
 */
export const startOptimization = async (
  dto: StartOptimizationDto,
): Promise<StartOptimizationResponse> => {
  const res = await fetch("/api/optimization/start", {
    ...defaultInit,
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(dto),
  });
  return json<StartOptimizationResponse>(res, "POST /optimization/start");
};

/** GET /optimization/:runId/status */
export const getStatus = async (
  runId: string,
): Promise<OptimizationStatusResponse> => {
  const res = await fetch(
    `/api/optimization/${encodeURIComponent(runId)}/status`,
    defaultInit,
  );
  return json<OptimizationStatusResponse>(
    res,
    `GET /optimization/${runId}/status`,
  );
};

/** GET /optimization/:runId/result?page&limit */
export const getResult = async (
  runId: string,
  page = 1,
  limit = 200,
): Promise<OptimizationResultResponse> => {
  const res = await fetch(
    `/api/optimization/${encodeURIComponent(runId)}/result?page=${page}&limit=${limit}`,
    defaultInit,
  );
  return json<OptimizationResultResponse>(
    res,
    `GET /optimization/${runId}/result`,
  );
};

/** GET /optimization/runs?page&limit — current user's runs, newest first. */
export const listRuns = async (
  page = 1,
  limit = 20,
): Promise<ListRunsResponse> => {
  const res = await fetch(
    `/api/optimization/runs?page=${page}&limit=${limit}`,
    defaultInit,
  );
  return json<ListRunsResponse>(res, "GET /optimization/runs");
};

/**
 * Same-origin URL for SSE; served by the dedicated Route Handler at
 * `app/api/optimization/[runId]/events/route.ts` to avoid Next.js rewrite buffering.
 */
export const sseUrl = (runId: string): string =>
  `/api/optimization/${encodeURIComponent(runId)}/events`;
