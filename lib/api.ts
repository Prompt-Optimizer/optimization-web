import type {
  StartOptimizationDto,
  StartOptimizationResponse,
} from "./types";

import { getToken } from "./auth";

const authHeaders = (): Record<string, string> => {
  const token = getToken();
  return token
    ? { Authorization: `Bearer ${token}` }
    : { "x-user-id": "anonymous" };
};

/**
 * POST /optimization/start
 * Returns the runId the client uses to subscribe to SSE and poll status.
 */
export const startOptimization = async (
  dto: StartOptimizationDto,
): Promise<StartOptimizationResponse> => {
  const res = await fetch("/api/optimization/start", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...authHeaders(),
    },
    body: JSON.stringify(dto),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(
      `POST /optimization/start failed: ${res.status} ${text}`,
    );
  }
  return (await res.json()) as StartOptimizationResponse;
};

/**
 * Build a same-origin URL for SSE. The gateway proxy in `next.config.ts`
 * maps `/api/*` to the upstream gateway.
 * The token is passed as a query param because EventSource does not support
 * custom headers.
 */
export const sseUrl = (runId: string): string => {
  const token = getToken();
  const base = `/api/optimization/${runId}/events`;
  return token ? `${base}?token=${encodeURIComponent(token)}` : base;
};
