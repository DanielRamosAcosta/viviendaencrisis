import { Hono } from "hono";
import { cors } from "hono/cors";
import { secureHeaders } from "hono/secure-headers";
import { logger } from "hono/logger";
import type { Env } from "./env";
import type { AppEnv } from "./types";
import { errorHandler } from "./lib/errors";
import { getDb } from "./db/client";
import { geoRoutes } from "./routes/geo";
import { pricesRoutes } from "./routes/prices";
import { authRoutes } from "./routes/auth";
import { usersRoutes } from "./routes/users";
import { webOrigins } from "./auth/auth";

export const createApp = (env: Env) => {
  const app = new Hono<AppEnv>();

  if (env.NODE_ENV !== "test") app.use(logger());
  app.use(secureHeaders());
  app.use(
    "/api/*",
    cors({
      // Session cookie is sent cross-origin from the web app: credentials + explicit origins (never "*")
      origin: [
        ...new Set([...env.CORS_ORIGINS.split(",").map((s) => s.trim()), ...webOrigins(env)]),
      ],
      credentials: true,
      allowHeaders: ["Content-Type", "Authorization"],
      allowMethods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
      maxAge: 600,
    }),
  );
  app.use(async (c, next) => {
    c.set("env", env);
    await next();
  });

  app.get("/api/health", async (c) => {
    let db: "ok" | "down" = "down";
    try {
      await getDb().command({ ping: 1 });
      db = "ok";
    } catch {
      /* db down */
    }
    return c.json({ status: "ok", db });
  });

  app.route("/api/geo", geoRoutes);
  app.route("/api/prices", pricesRoutes);
  app.route("/api/auth", authRoutes);
  // /api/users/* and /api/admin/* are both owned by the users stream
  app.route("/api", usersRoutes);

  app.notFound((c) => c.json({ error: { code: "not_found", message: "Route not found" } }, 404));
  app.onError(errorHandler);
  return app;
};
