import { Hono } from "hono";
import { UpdateProfileInput, type SessionInfo } from "@viviendaencrisis/shared";
import type { AppEnv } from "../../types";
import { getDb } from "../../db/client";
import { ApiException } from "../../lib/errors";
import { validate } from "../../lib/validate";
import { requireAuth, resolveSession } from "../../middleware/auth";
import {
  countActiveAdmins,
  deleteUserData,
  findUserById,
  toPublicUser,
  users,
} from "../../auth/users";
import { adminRoutes } from "../admin";

/** /api/me, /api/users/* and /api/admin/*. Contract: packages/shared/src/schemas/api.ts */
export const usersRoutes = new Hono<AppEnv>();

const unauthorized = () => new ApiException(401, "unauthorized", "Authentication required");

usersRoutes.get("/me", async (c) => {
  const { session } = await resolveSession(c);
  const user = await findUserById(getDb(), session.userId);
  if (!user) throw unauthorized();
  const body: SessionInfo = {
    user: toPublicUser(user),
    expiresAt: new Date(session.expiresAt).toISOString(),
  };
  return c.json(body);
});

usersRoutes.patch("/users/me", requireAuth, validate("json", UpdateProfileInput), async (c) => {
  const { name } = c.req.valid("json");
  const db = getDb();
  const current = await findUserById(db, c.get("user")!.id);
  if (!current) throw unauthorized();
  const updated = await users(db).findOneAndUpdate(
    { _id: current._id },
    { $set: { name, updatedAt: new Date() } },
    { returnDocument: "after" },
  );
  if (!updated) throw unauthorized();
  return c.json(toPublicUser(updated));
});

usersRoutes.delete("/users/me", requireAuth, async (c) => {
  const db = getDb();
  const user = await findUserById(db, c.get("user")!.id);
  if (!user) throw unauthorized();
  if (user.role === "admin" && !user.banned && (await countActiveAdmins(db)) <= 1) {
    throw new ApiException(409, "last_admin", "The last administrator cannot delete their account");
  }
  await deleteUserData(db, user);
  return c.body(null, 204);
});

usersRoutes.route("/admin", adminRoutes);
