import type { Db } from "mongodb";

/**
 * Load metadata: one document in `etl_runs` describing the last load, read by GET /api/admin/stats
 * (AdminStats.data.lastLoadAt). Keep the collection and id in sync with apps/api/src/db/collections.ts.
 */
export const ETL_RUNS_COLLECTION = "etl_runs";
export const LAST_LOAD_ID = "last_load";

export interface LoadRunDoc {
  _id: typeof LAST_LOAD_ID;
  loadedAt: Date;
  geodata: number;
  priceSeries: number;
}

export const buildLoadRun = (
  counts: { geodata: number; priceSeries: number },
  loadedAt = new Date(),
): LoadRunDoc => ({ _id: LAST_LOAD_ID, loadedAt, ...counts });

/** Upserts the last-load document with the current collection counts. Touches nothing else. */
export async function recordLoad(db: Db, loadedAt = new Date()): Promise<LoadRunDoc> {
  const [geodata, priceSeries] = await Promise.all([
    db.collection("geodata").countDocuments(),
    db.collection("price_series").estimatedDocumentCount(),
  ]);
  const doc = buildLoadRun({ geodata, priceSeries }, loadedAt);
  await db
    .collection<LoadRunDoc>(ETL_RUNS_COLLECTION)
    .replaceOne({ _id: LAST_LOAD_ID }, doc, { upsert: true });
  return doc;
}
