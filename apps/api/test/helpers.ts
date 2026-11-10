import { MongoMemoryServer } from "mongodb-memory-server";
import { MongoClient } from "mongodb";
import { setDb } from "../src/db/client";
import { createApp } from "../src/app";
import { loadEnv } from "../src/env";

/** Spins up an in-memory MongoDB and an app instance for integration tests. */
export const setupTestApp = async () => {
  // MONGO_TEST_URI: external Mongo (e.g. `docker run -p 27018:27017 mongo:8.0`), needed on NixOS where
  // mongodb-memory-server cannot download binaries. Otherwise an in-memory server is used (CI).
  const external = process.env.MONGO_TEST_URI;
  const mongod = external ? null : await MongoMemoryServer.create();
  const client = await MongoClient.connect(external ?? mongod!.getUri());
  const db = client.db(`test_${process.pid}_${Math.random().toString(36).slice(2, 8)}`);
  setDb(db);
  const env = loadEnv({
    NODE_ENV: "test",
    BETTER_AUTH_SECRET: "test-secret-test-secret-test-secret-1234",
  });
  const app = createApp(env);
  const teardown = async () => {
    setDb(null);
    await db.dropDatabase().catch(() => undefined);
    await client.close();
    await mongod?.stop();
  };
  return { app, db, env, teardown };
};
