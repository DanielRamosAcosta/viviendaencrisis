import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import { withSentryConfig } from "@sentry/nextjs/config";
import { DEVICE_SIZES, IMAGE_SIZES } from "./src/lib/images/sizes";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Docker image uses the standalone server output
  output: "standalone",
  outputFileTracingRoot: new URL("../../", import.meta.url).pathname,
  transpilePackages: ["@viviendaencrisis/shared"],
  images: {
    // No runtime optimizer: every srcset width is encoded to AVIF + WebP at build time
    // (scripts/images/variants.mts) and the loader maps next/image requests to those static files.
    loader: "custom",
    loaderFile: "./src/lib/images/loader.ts",
    deviceSizes: DEVICE_SIZES,
    imageSizes: IMAGE_SIZES,
  },
  headers() {
    // Build-time variants are versioned by the content hash in their ?v= query (see the loader)
    return Promise.resolve([
      {
        source: "/_img/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
    ]);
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
  // Errors only: tree-shake tracing and debug logging out of the bundles
  bundleSizeOptimizations: { excludeTracing: true, excludeDebugStatements: true },
});
