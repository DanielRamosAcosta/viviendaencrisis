/**
 * Records the data currently in MongoDB as the last load (etl_runs), without loading, dropping or
 * rewriting any data. Use it on a database that was loaded before load runs were recorded.
 * Env: MONGO_URI (required), MONGO_DB (default "viviendaencrisis").
 */
import { MongoClient } from "mongodb";
import { recordLoad } from "./lib/runs.js";

async function main() {
  const uri = process.env.MONGO_URI;
  if (!uri) throw new Error("MONGO_URI is not set");
  const client = new MongoClient(uri, { appName: "viviendaencrisis-etl" });
  await client.connect();
  try {
    const run = await recordLoad(client.db(process.env.MONGO_DB || "viviendaencrisis"));
    console.log(
      `[record-load] ${run.loadedAt.toISOString()} geodata=${run.geodata} price_series=${run.priceSeries}`,
    );
  } finally {
    await client.close();
  }
}

main().catch((err) => {
  // Never print the connection string.
  console.error(
    `[record-load] failed: ${(err as Error).message?.replace(/mongodb(\+srv)?:\/\/\S+/g, "mongodb://***")}`,
  );
  process.exit(1);
});
