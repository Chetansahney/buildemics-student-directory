import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
  experimental: {
    serverActions: { bodySizeLimit: "4.5mb" },
  },
  async rewrites() {
    // Clean markdown twin of every profile, for LLMs: /students/<slug>.md
    return [{ source: "/students/:slug.md", destination: "/api/students/:slug/markdown" }];
  },
};

export default nextConfig;
