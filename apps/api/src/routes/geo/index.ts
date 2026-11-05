import { Hono } from "hono";
import type { AppEnv } from "../../types";

/** Owner: see apps/api/README.md (route ownership). Contract: packages/shared/src/schemas/api.ts */
export const geoRoutes = new Hono<AppEnv>();

geoRoutes.get("/__stub", (c) => c.json({ todo: "geo" }, 501));
