import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
    // Condition report photos are sent through a Server Action. The default limit is 1 MB;
    // lib/upload-rules.ts caps photos at 4 MB per report, and Vercel caps requests at 4.5 MB.
    serverActions: {
      bodySizeLimit: "4.5mb",
    },
  },
  // Photos are in a private Blob store and served by /api/condition-photos, so no remote image hosts are needed.
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
