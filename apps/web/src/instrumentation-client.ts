import * as Sentry from "@sentry/nextjs";

// Browser error and performance monitoring (no PII, no session replay)
Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  enabled: process.env.NODE_ENV === "production" && Boolean(process.env.NEXT_PUBLIC_SENTRY_DSN),
  tracesSampleRate: 0.1,
  // No PII: no user info, cookies, headers or bodies
  dataCollection: { userInfo: false, cookies: false, httpHeaders: false, httpBodies: [] },
});

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
