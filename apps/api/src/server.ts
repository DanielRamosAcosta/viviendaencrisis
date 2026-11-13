import "./instrument";
import { serve } from "@hono/node-server";
import { createApp } from "./app";
import { connectDb, closeDb } from "./db/client";
import { loadEnv } from "./env";

const env = loadEnv();
await connectDb(env.MONGO_URI, env.MONGO_DB);
const app = createApp(env);

const server = serve({ fetch: app.fetch, port: env.PORT, hostname: "0.0.0.0" }, (info) => {
  console.log(`API listening on :${info.port}`);
});

const shutdown = async () => {
  server.close();
  await closeDb();
  process.exit(0);
};
process.on("SIGTERM", () => void shutdown());
process.on("SIGINT", () => void shutdown());
