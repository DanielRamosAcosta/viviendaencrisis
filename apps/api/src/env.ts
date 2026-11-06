import { z } from "zod";

const Env = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().default(8080),
  MONGO_URI: z.string().min(1).default("mongodb://localhost:27017/viviendaencrisis"),
  MONGO_DB: z.string().default("viviendaencrisis"),
  /** Better Auth secret (signs session cookies and tokens) */
  BETTER_AUTH_SECRET: z.string().min(32).default("dev-only-secret-change-me-dev-only-secret"),
  /** Public base URL of this API, e.g. https://api.viviendaencrisis.com */
  API_PUBLIC_URL: z.string().url().default("http://localhost:8080"),
  /** Public base URL of the web app (magic link redirects), e.g. https://viviendaencrisis.com */
  WEB_PUBLIC_URL: z.string().url().default("http://localhost:3000"),
  /** Parent domain for the shared session cookie in production, e.g. viviendaencrisis.com */
  COOKIE_DOMAIN: z.string().optional(),
  /** Scaleway Transactional Email (SMTP or API); when unset, magic links are logged to stdout (dev only) */
  SCW_SECRET_KEY: z.string().optional(),
  SCW_DEFAULT_PROJECT_ID: z.string().optional(),
  EMAIL_FROM: z.string().default("Vivienda en Crisis <no-reply@viviendaencrisis.com>"),
  SENTRY_DSN: z.string().optional(),
  CORS_ORIGINS: z.string().default("http://localhost:3000"),
});

export type Env = z.infer<typeof Env>;

export const loadEnv = (source: NodeJS.ProcessEnv = process.env): Env => {
  const env = Env.parse(source);
  if (env.NODE_ENV === "production" && env.BETTER_AUTH_SECRET.startsWith("dev-only")) {
    throw new Error("BETTER_AUTH_SECRET must be set in production");
  }
  return env;
};
