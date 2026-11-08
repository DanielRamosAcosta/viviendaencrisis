import { Hono } from "hono";
import type { AppEnv } from "../../types";
import { getAuth } from "../../auth/auth";

/** Better Auth handler (passwordless magic link). Mounted at /api/auth/*. Contract: packages/shared/src/schemas/api.ts */
export const authRoutes = new Hono<AppEnv>();

authRoutes.on(["GET", "POST"], "/*", (c) => getAuth(c.get("env")).handler(c.req.raw));
