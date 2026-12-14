import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    agentUpgrade: "security",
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
