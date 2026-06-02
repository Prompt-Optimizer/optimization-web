import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  async rewrites() {
    const gateway =
      process.env.NEXT_PUBLIC_GATEWAY_URL ?? "http://localhost:80";
    return [
      { source: "/api/:path*", destination: `${gateway}/api/v1/:path*` },
    ];
  },
};

export default nextConfig;
