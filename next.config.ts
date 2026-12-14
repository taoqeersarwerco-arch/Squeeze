import type { NextConfig } from "next";
import { buildCspHeader, PERMISSIONS_POLICY_VALUE } from "./src/lib/csp";

const isDev = process.env.NODE_ENV === "development";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    agentUpgrade: "security",
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          {
            key: "Content-Security-Policy",
            value: buildCspHeader(isDev),
          },
          {
            key: "Permissions-Policy",
            value: PERMISSIONS_POLICY_VALUE,
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
        ],
      },
      {
        source: "/sw.js",
        headers: [
          {
            key: "Cache-Control",
            value: "no-cache, no-store, must-revalidate",
          },
        ],
      },
    ];
  },
  turbopack: {
    resolveAlias: {
      canvas: "./src/lib/empty-module.ts",
      "@napi-rs/canvas": "./src/lib/empty-module.ts",
      "onnxruntime-node": "./src/lib/empty-module.ts",
      sharp: "./src/lib/empty-module.ts",
    },
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
