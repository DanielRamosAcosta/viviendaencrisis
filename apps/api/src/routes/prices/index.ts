import { Hono } from "hono";
import {
  AffordabilityQuery,
  AffordabilitySeriesQuery,
  SeriesQuery,
  SnapshotQuery,
  TensionQuery,
} from "@viviendaencrisis/shared";
import type { AppEnv } from "../../types";
import { validate } from "../../lib/validate";
import { publicCache } from "../../lib/cache";
import {
  getAffordability,
  getAffordabilitySeries,
  getMeta,
  getSeries,
  getSnapshot,
  getTension,
  seriesCsv,
} from "../../services/prices";

/** Owner: see apps/api/README.md (route ownership). Contract: packages/shared/src/schemas/api.ts */
export const pricesRoutes = new Hono<AppEnv>()
  .use(publicCache)
  .get("/meta", async (c) => c.json(await getMeta()))
  .get("/series", validate("query", SeriesQuery), async (c) =>
    c.json(await getSeries(c.req.valid("query"))),
  )
  .get("/snapshot", validate("query", SnapshotQuery), async (c) =>
    c.json(await getSnapshot(c.req.valid("query"))),
  )
  .get("/affordability", validate("query", AffordabilityQuery), async (c) =>
    c.json(await getAffordability(c.req.valid("query"))),
  )
  .get("/affordability/series", validate("query", AffordabilitySeriesQuery), async (c) =>
    c.json(await getAffordabilitySeries(c.req.valid("query"))),
  )
  .get("/tension", validate("query", TensionQuery), async (c) =>
    c.json(await getTension(c.req.valid("query"))),
  )
  .get("/export.csv", validate("query", SeriesQuery), async (c) => {
    const query = c.req.valid("query");
    c.header("Content-Type", "text/csv; charset=utf-8");
    c.header(
      "Content-Disposition",
      `attachment; filename="vivienda-en-crisis-${query.indicator}.csv"`,
    );
    return c.body(seriesCsv(await getSeries(query)));
  });
