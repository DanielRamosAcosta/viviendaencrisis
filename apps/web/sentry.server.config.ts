import * as Sentry from "@sentry/nextjs";

// Server-side (Node.js runtime) error and performance monitoring
Sentry.init({
  dsn: process.env.SENTRY_DSN ?? process.env.NEXT_PUBLIC_SENTRY_DSN,
  enabled: process.env.NODE_ENV === "production",
  release: process.env.SENTRY_RELEASE || undefined,
  tracesSampleRate: 0.1,
  // No PII: no user info, cookies, headers or bodies
  dataCollection: { userInfo: false, cookies: false, httpHeaders: false, httpBodies: [] },
});
