import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  async rewrites() {
    const gateway =
      process.env.GATEWAY_URL ?? "http://localhost:80";
    return [
      { source: "/api/:path*", destination: `${gateway}/api/v1/:path*` },
    ];
  },
};

export default nextConfig;
