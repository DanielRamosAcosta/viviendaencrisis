/**
 * LOAD: upserts data/processed into MongoDB (idempotent).
 *   - geodata: geodata.json + geometry decoded from geometries/*.topojson (cleaned, RFC 7946 winding).
 *     Geometries MongoDB rejects for the 2dsphere index are stored as null and reported.
 *   - price_series: price_series.ndjson, upsert by the contract unique key.
 *   - etl_runs: upserts the last-load document (timestamp + counts) shown in the admin dashboard.
 * Env: MONGO_URI (required), MONGO_DB (default "viviendaencrisis").
 */
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { MongoBulkWriteError, MongoClient, type AnyBulkWriteOperation } from "mongodb";
import { feature } from "topojson-client";
import type { Topology } from "topojson-specification";
import type { MultiPolygon, Polygon } from "geojson";
import { cleanGeometry, repairGeometry } from "./lib/geo.js";
import { GEOMETRIES_DIR, PROCESSED_DIR } from "./lib/paths.js";
import { recordLoad } from "./lib/runs.js";
import type { GeoData, GeoDataLite, PriceSeries } from "./lib/types.js";

const BATCH = 1000;
const GEO_BATCH = 250;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function log(msg: string) {
  console.log(`[load] ${msg}`);
}

/** Regions/provinces from the overview files; municipalities from the per-province detail files. */
async function loadGeometries(): Promise<Map<string, Polygon | MultiPolygon | null>> {
  const out = new Map<string, Polygon | MultiPolygon | null>();
  const files: [string, string][] = [
    ["regions.topojson", "regions"],
    ["provinces.topojson", "provinces"],
  ];
  const detailDir = path.join(GEOMETRIES_DIR, "municipalities");
  for (const f of (await readdir(detailDir)).filter((x) => x.endsWith(".topojson")))
    files.push([path.join("municipalities", f), "municipalities"]);
  for (const [file, layer] of files) {
    const topo = JSON.parse(await readFile(path.join(GEOMETRIES_DIR, file), "utf8")) as Topology;
    const fc = feature(topo, topo.objects[layer]) as unknown as GeoJSON.FeatureCollection;
    for (const f of fc.features)
      out.set(String(f.id), cleanGeometry(f.geometry as Polygon | MultiPolygon));
  }
  return out;
}

async function main() {
  const uri = process.env.MONGO_URI;
  if (!uri) throw new Error("MONGO_URI is not set");
  const dbName = process.env.MONGO_DB || "viviendaencrisis";

  const geodata = JSON.parse(
    await readFile(path.join(PROCESSED_DIR, "geodata.json"), "utf8"),
  ) as GeoDataLite[];
  const series = (await readFile(path.join(PROCESSED_DIR, "price_series.ndjson"), "utf8"))
    .split("\n")
    .filter(Boolean)
    .map((l) => JSON.parse(l) as PriceSeries);
  const geometries = await loadGeometries();

  const client = new MongoClient(uri, { appName: "viviendaencrisis-etl" });
  await client.connect();
  try {
    const db = client.db(dbName);
    const geoCol = db.collection<GeoData>("geodata");
    const psCol = db.collection<PriceSeries>("price_series");

    // --drop: recreate both collections from scratch (e.g. after a contract change).
    if (process.argv.includes("--drop")) {
      const existing = new Set((await db.listCollections().toArray()).map((c) => c.name));
      for (const name of ["geodata", "price_series"])
        if (existing.has(name)) {
          await db.dropCollection(name);
          log(`dropped collection ${name}`);
        }
    }

    await geoCol.createIndex({ code: 1 }, { unique: true, name: "code_unique" });
    await geoCol.createIndex({ level: 1, parentCode: 1 }, { name: "level_parent" });
    await geoCol.createIndex({ geometry: "2dsphere" }, { name: "geometry_2dsphere" });
    await psCol.createIndex(
      { geoCode: 1, indicator: 1, unit: 1, periodicity: 1, year: 1, period: 1, source: 1 },
      { unique: true, name: "series_unique" },
    );
    await psCol.createIndex(
      { indicator: 1, year: 1, period: 1 },
      { name: "indicator_year_period" },
    );

    // ---- geodata
    const docs: GeoData[] = geodata.map((g) => ({
      ...g,
      geometry: geometries.get(g.code) ?? null,
    }));
    const rejected: string[] = [];
    const repaired: string[] = [];
    for (let i = 0; i < docs.length; i += GEO_BATCH) {
      const batch = docs.slice(i, i + GEO_BATCH);
      const ops: AnyBulkWriteOperation<GeoData>[] = batch.map((d) => ({
        replaceOne: { filter: { code: d.code }, replacement: d, upsert: true },
      }));
      try {
        await geoCol.bulkWrite(ops, { ordered: false });
      } catch (err) {
        if (!(err instanceof MongoBulkWriteError)) throw err;
        const failed = (Array.isArray(err.writeErrors) ? err.writeErrors : [err.writeErrors]).map(
          (e) => batch[e.index],
        );
        // Geometry not accepted by the 2dsphere index (self-intersections introduced by the
        // simplification): try a topological repair, otherwise store null.
        for (const d of failed) {
          const fixed = d.geometry ? repairGeometry(d.geometry) : null;
          try {
            if (!fixed) throw new Error("unrepairable");
            await geoCol.replaceOne({ code: d.code }, { ...d, geometry: fixed }, { upsert: true });
            repaired.push(d.code);
          } catch {
            rejected.push(d.code);
            await geoCol.replaceOne({ code: d.code }, { ...d, geometry: null }, { upsert: true });
          }
        }
      }
      await sleep(100);
    }
    const noGeometry = docs.filter((d) => !d.geometry).map((d) => d.code);
    log(
      `geodata upserted: ${docs.length} (without source geometry: ${noGeometry.length} [${noGeometry.join(", ")}], ` +
        `repaired: ${repaired.length}, rejected -> null: ${rejected.length})`,
    );
    if (repaired.length) log(`repaired geometries: ${repaired.join(", ")}`);
    if (rejected.length) log(`rejected geometries: ${rejected.join(", ")}`);

    // ---- price_series
    let upserted = 0;
    let modified = 0;
    const skipSeries = process.argv.includes("--geodata-only");
    for (let i = 0; !skipSeries && i < series.length; i += BATCH) {
      const batch = series.slice(i, i + BATCH);
      const res = await psCol.bulkWrite(
        batch.map((s) => ({
          replaceOne: {
            filter: {
              geoCode: s.geoCode,
              indicator: s.indicator,
              unit: s.unit,
              periodicity: s.periodicity,
              year: s.year,
              period: s.period,
              source: s.source,
            },
            replacement: s,
            upsert: true,
          },
        })),
        { ordered: false },
      );
      upserted += res.upsertedCount;
      modified += res.modifiedCount;
      if ((i / BATCH) % 10 === 0)
        log(`price_series ${Math.min(i + BATCH, series.length)}/${series.length}`);
      await sleep(150);
    }
    log(`price_series: ${series.length} processed (${upserted} inserted, ${modified} updated)`);

    const run = await recordLoad(db);
    log(`recorded load run at ${run.loadedAt.toISOString()}`);

    const stats = await db.command({ dbStats: 1, scale: 1024 * 1024 });
    log(
      `db ${dbName}: geodata=${await geoCol.countDocuments()} price_series=${await psCol.countDocuments()} ` +
        `dataSize=${stats.dataSize.toFixed(1)}MB storageSize=${stats.storageSize.toFixed(1)}MB indexSize=${stats.indexSize.toFixed(1)}MB`,
    );
  } finally {
    await client.close();
  }
}

main().catch((err) => {
  // Never print the connection string.
  console.error(
    `[load] failed: ${(err as Error).message?.replace(/mongodb(\+srv)?:\/\/\S+/g, "mongodb://***")}`,
  );
  process.exit(1);
});
