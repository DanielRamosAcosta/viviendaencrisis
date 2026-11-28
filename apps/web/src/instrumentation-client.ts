import * as Sentry from "@sentry/nextjs";

// Browser error monitoring only (no tracing: it cost ~600 ms of mobile TBT; no PII, no session replay)
Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  enabled: process.env.NODE_ENV === "production" && Boolean(process.env.NEXT_PUBLIC_SENTRY_DSN),
  // No PII: no user info, cookies, headers or bodies
  dataCollection: { userInfo: false, cookies: false, httpHeaders: false, httpBodies: [] },
});
