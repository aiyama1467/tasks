import { withSentryConfig } from "@sentry/nextjs/config";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
};

export default withSentryConfig(nextConfig, {
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  // Only print source map upload logs in CI.
  silent: !process.env.CI,
  // Upload a wider set of client source maps for readable stack traces.
  widenClientFileUpload: true,
  bundleSizeOptimizations: {
    // Tree-shake Sentry debug logger statements to reduce bundle size
    // (replaces the `disableLogger` option removed in v11; works for both
    // webpack and Turbopack).
    excludeDebugStatements: true,
  },
});
