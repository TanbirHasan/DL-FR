import type { NextConfig } from "next";

const apiUrl = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000").replace(/\/$/, "");

const nextConfig: NextConfig = {
  async headers() {
    return ["/ontik/:path*", "/api/ontik/:path*"].map((source) => ({
      source,
      headers: [
        { key: "X-Robots-Tag", value: "noindex, nofollow" },
        { key: "Cache-Control", value: "private, no-store" },
      ],
    }));
  },
  async rewrites() {
    return ["ingest", "state"].map((route) => ({
      source: `/api/ontik/${route}`,
      destination: `${apiUrl}/api/ontik/${route}`,
    }));
  },
};

export default nextConfig;
