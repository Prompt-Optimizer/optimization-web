import type {
  StartOptimizationDto,
  StartOptimizationResponse,
} from "./types";

const USER_ID =
  (typeof process !== "undefined" && process.env.NEXT_PUBLIC_USER_ID) ||
  "anonymous";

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
      "x-user-id": USER_ID,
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
}

/**
 * Build a same-origin URL for SSE. The gateway proxy in `next.config.ts`
 * maps `/api/*` to the upstream gateway.
 */
export const sseUrl = (runId: string): string => {
  return `/api/optimization/${runId}/events`;
}
