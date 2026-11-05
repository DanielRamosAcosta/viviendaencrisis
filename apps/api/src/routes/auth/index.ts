import { Hono } from "hono";
import type { AppEnv } from "../../types";

/** Owner: see apps/api/README.md (route ownership). Contract: packages/shared/src/schemas/api.ts */
export const authRoutes = new Hono<AppEnv>();

authRoutes.get("/__stub", (c) => c.json({ todo: "auth" }, 501));
