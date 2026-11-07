import { Hono } from "hono";
import { z } from "zod";
import { GeoCode, GeoListQuery, GeoLocateQuery } from "@viviendaencrisis/shared";
import type { AppEnv } from "../../types";
import { validate } from "../../lib/validate";
import { notFound } from "../../lib/errors";
import { publicCache } from "../../lib/cache";
import { getZone, listZones, locateZone } from "../../services/geo";

/** Owner: see apps/api/README.md (route ownership). Contract: packages/shared/src/schemas/api.ts */
export const geoRoutes = new Hono<AppEnv>()
  .use(publicCache)
  .get("/", validate("query", GeoListQuery), async (c) =>
    c.json(await listZones(c.req.valid("query"))),
  )
  .get("/locate", validate("query", GeoLocateQuery), async (c) => {
    const { lat, lng, level } = c.req.valid("query");
    const zone = await locateZone(lat, lng, level);
    if (!zone) throw notFound("Zone");
    return c.json(zone);
  })
  .get("/:code", validate("param", z.object({ code: GeoCode })), async (c) => {
    const zone = await getZone(c.req.valid("param").code);
    if (!zone) throw notFound("Zone");
    return c.json(zone);
  });
