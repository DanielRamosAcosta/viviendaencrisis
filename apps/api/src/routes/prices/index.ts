import { Hono } from "hono";
import type { AppEnv } from "../../types";

/** Owner: see apps/api/README.md (route ownership). Contract: packages/shared/src/schemas/api.ts */
export const pricesRoutes = new Hono<AppEnv>();

pricesRoutes.get("/__stub", (c) => c.json({ todo: "prices" }, 501));
