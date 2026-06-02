import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  async rewrites() {
    // Proxy /api/* to the optimization-gateway during dev so we can use
    // same-origin paths and avoid CORS. Override via NEXT_PUBLIC_GATEWAY_URL.
    const gateway =
      process.env.NEXT_PUBLIC_GATEWAY_URL ?? "http://localhost:3000";
    return [{ source: "/api/:path*", destination: `${gateway}/:path*` }];
  },
};

export default nextConfig;
