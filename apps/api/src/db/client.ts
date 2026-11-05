import { MongoClient, type Db } from "mongodb";

let client: MongoClient | null = null;
let db: Db | null = null;

/** Connects once and reuses the connection pool across requests (container runtime). */
export const connectDb = async (uri: string, dbName: string): Promise<Db> => {
  if (db) return db;
  client = new MongoClient(uri, { maxPoolSize: 10, serverSelectionTimeoutMS: 8000 });
  await client.connect();
  db = client.db(dbName);
  return db;
};

/** For tests: inject an already connected Db. */
export const setDb = (value: Db | null) => {
  db = value;
};

export const getDb = (): Db => {
  if (!db) throw new Error("Database not connected");
  return db;
};

export const closeDb = async () => {
  await client?.close();
  client = null;
  db = null;
};
