import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { createAuthMiddleware } from "better-auth/api";
import { magicLink } from "better-auth/plugins/magic-link";
import type { Db } from "mongodb";
import type { Env } from "../env";
import { getDb } from "../db/client";
import { getEmailSender, renderMagicLinkEmail } from "./email";
import { ensureAuthIndexes, findUserById } from "./users";

export const MAGIC_LINK_TTL_SECONDS = 10 * 60;
const DAY = 60 * 60 * 24;

/** Web app origins allowed for CORS-with-credentials and as magic link callback targets. */
export const webOrigins = (env: Env): string[] => {
  const url = new URL(env.WEB_PUBLIC_URL);
  const origins = [url.origin];
  if (url.hostname.includes(".") && !url.hostname.startsWith("www.")) {
    origins.push(`${url.protocol}//www.${url.host}`);
  }
  return origins;
};

export const createAuth = (env: Env, db: Db) => {
  const production = env.NODE_ENV === "production";
  const web = new URL(env.WEB_PUBLIC_URL).origin;
  return betterAuth({
    appName: "Vivienda en Crisis",
    baseURL: env.API_PUBLIC_URL,
    basePath: "/api/auth",
    secret: env.BETTER_AUTH_SECRET,
    // No client: standalone Mongo (tests) has no transactions; every write here is single-document.
    database: mongodbAdapter(db),
    // Better Auth rejects callbackURL/errorCallbackURL outside these origins (no open redirects).
    trustedOrigins: webOrigins(env),
    emailAndPassword: { enabled: false },
    user: {
      additionalFields: {
        role: { type: "string", defaultValue: "user", input: false },
        banned: { type: "boolean", defaultValue: false, input: false },
      },
    },
    session: { expiresIn: 7 * DAY, updateAge: DAY },
    rateLimit: { enabled: production, window: 60, max: 100 },
    advanced: {
      // Better Auth skips origin/callback checks under NODE_ENV=test by default; keep them on everywhere.
      disableOriginCheck: false,
      useSecureCookies: production,
      defaultCookieAttributes: { httpOnly: true, sameSite: "lax", secure: production },
      crossSubDomainCookies:
        production && env.COOKIE_DOMAIN ? { enabled: true, domain: env.COOKIE_DOMAIN } : undefined,
    },
    hooks: {
      // Without explicit callbacks Better Auth would redirect to the API host; default them to the web app.
      before: createAuthMiddleware(async (ctx) => {
        if (ctx.path !== "/sign-in/magic-link" || !ctx.body) return;
        return {
          context: {
            ...ctx,
            body: {
              ...ctx.body,
              callbackURL: ctx.body.callbackURL ?? `${web}/account`,
              errorCallbackURL: ctx.body.errorCallbackURL ?? `${web}/login`,
            },
          },
        };
      }),
    },
    databaseHooks: {
      session: {
        create: {
          // Banned users cannot obtain new sessions.
          before: async (session) => {
            const user = await findUserById(db, session.userId);
            if (user?.banned) return false;
          },
        },
      },
    },
    plugins: [
      magicLink({
        expiresIn: MAGIC_LINK_TTL_SECONDS,
        storeToken: "hashed",
        rateLimit: { window: 60, max: 5 },
        sendMagicLink: async ({ email, url }) => {
          const content = renderMagicLinkEmail(url, MAGIC_LINK_TTL_SECONDS / 60);
          await getEmailSender(env)({ to: email, ...content });
        },
      }),
    ],
  });
};

export type Auth = ReturnType<typeof createAuth>;

let cached: { env: Env; db: Db; auth: Auth } | null = null;

/** One Better Auth instance per (env, db); rebuilt when tests inject another database. */
export const getAuth = (env: Env): Auth => {
  const db = getDb();
  if (!cached || cached.env !== env || cached.db !== db) {
    cached = { env, db, auth: createAuth(env, db) };
    ensureAuthIndexes(db).catch((err) => console.error("auth indexes:", err));
  }
  return cached.auth;
};
