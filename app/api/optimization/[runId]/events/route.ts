import type { NextRequest } from "next/server";

// SSE must stream incrementally. The catch-all `/api/:path*` rewrite in
// next.config buffers proxied responses, which breaks Server-Sent Events, so
// this dedicated Route Handler proxies the gateway stream straight through.
// A filesystem route takes precedence over `afterFiles` rewrites for this path.
export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const fetchCache = "force-no-store";

const GATEWAY_URL = process.env.GATEWAY_URL ?? "http://localhost:80";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ runId: string }> },
) {
  const { runId } = await params;
  const upstream = `${GATEWAY_URL}/api/v1/optimization/${encodeURIComponent(runId)}/events`;

  const headers = new Headers({ Accept: "text/event-stream" });
  const cookie = req.headers.get("cookie");
  if (cookie) headers.set("cookie", cookie);

  let upstreamRes: Response;
  try {
    upstreamRes = await fetch(upstream, {
      headers,
      // Abort the upstream connection when the browser disconnects.
      signal: req.signal,
      cache: "no-store",
    });
  } catch {
    return new Response("upstream sse unavailable", { status: 502 });
  }

  if (!upstreamRes.ok || !upstreamRes.body) {
    return new Response(`upstream sse failed: ${upstreamRes.status}`, {
      status: upstreamRes.status || 502,
    });
  }

  return new Response(upstreamRes.body, {
    status: 200,
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      // Disable proxy buffering (nginx and similar) end-to-end.
      "X-Accel-Buffering": "no",
    },
  });
}
