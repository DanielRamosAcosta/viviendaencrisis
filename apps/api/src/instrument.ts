import * as Sentry from "@sentry/node";

// Must be imported before any other module so auto-instrumentation can patch them
Sentry.init({
  dsn: process.env.SENTRY_DSN,
  enabled: Boolean(process.env.SENTRY_DSN) && process.env.NODE_ENV === "production",
  release: process.env.SENTRY_RELEASE || undefined,
  environment: process.env.NODE_ENV,
  tracesSampleRate: 0.1,
  // No PII: no user info, cookies, headers or bodies
  dataCollection: { userInfo: false, cookies: false, httpHeaders: false, httpBodies: [] },
});
