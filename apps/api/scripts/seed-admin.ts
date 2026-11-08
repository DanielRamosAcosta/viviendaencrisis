/**
 * Creates or promotes an administrator (idempotent).
 * Usage: pnpm --filter @viviendaencrisis/api seed:admin <email>   (uses MONGO_URI / MONGO_DB)
 */
import { z } from "zod";
import { closeDb, connectDb } from "../src/db/client";
import { loadEnv } from "../src/env";
import { promoteToAdmin } from "../src/auth/users";

const email = z.email().safeParse(process.argv[2]);
if (!email.success) {
  console.error("Usage: pnpm --filter @viviendaencrisis/api seed:admin <email>");
  process.exit(1);
}

const env = loadEnv();
const db = await connectDb(env.MONGO_URI, env.MONGO_DB);
try {
  const { email: saved, created } = await promoteToAdmin(db, email.data);
  console.log(`${created ? "Created" : "Promoted"} admin ${saved} in database "${env.MONGO_DB}"`);
} finally {
  await closeDb();
}
