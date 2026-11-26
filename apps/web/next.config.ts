import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import { withSentryConfig } from "@sentry/nextjs/config";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Docker image uses the standalone server output
  output: "standalone",
  outputFileTracingRoot: new URL("../../", import.meta.url).pathname,
  transpilePackages: ["@viviendaencrisis/shared"],
  images: {
    // WebP only: AVIF encoding on the small serverless container took ~9 s per variant on a cold cache.
    formats: ["image/webp"],
    // Optimized variants are immutable per build: keep them cached for 30 days.
    minimumCacheTTL: 2592000,
    // Defaults plus 480/560 so ~300 px mobile images at DPR 1.75–2 are not served at 640 w.
    imageSizes: [32, 48, 64, 96, 128, 256, 384, 480, 560],
  },
};

// Source maps are uploaded to Sentry only when SENTRY_AUTH_TOKEN is present (deploy pipeline)
export default withSentryConfig(withNextIntl(nextConfig), {
  org: process.env.SENTRY_ORG,
  project: "viviendaencrisis-web",
  sentryUrl: process.env.SENTRY_URL ?? "https://de.sentry.io",
  authToken: process.env.SENTRY_AUTH_TOKEN,
  release: { name: process.env.SENTRY_RELEASE || undefined },
  sourcemaps: { disable: !process.env.SENTRY_AUTH_TOKEN },
  silent: !process.env.CI,
  telemetry: false,
});
