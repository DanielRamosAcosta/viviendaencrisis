import { Hono } from "hono";
import type { Filter } from "mongodb";
import {
  AdminUpdateUserInput,
  UserListQuery,
  type AdminStats,
  type UserPage,
} from "@viviendaencrisis/shared";
import type { AppEnv } from "../../types";
import { getDb } from "../../db/client";
import { etlRuns, geodata, LAST_LOAD_ID, priceSeries } from "../../db/collections";
import { ApiException, notFound } from "../../lib/errors";
import { validate } from "../../lib/validate";
import { requireAuth, requireRole } from "../../middleware/auth";
import {
  countActiveAdmins,
  deleteUserData,
  findUserById,
  revokeSessions,
  toPublicUser,
  users,
  type UserDoc,
} from "../../auth/users";

/** /api/admin/* (session + role admin). Contract: packages/shared/src/schemas/api.ts */
export const adminRoutes = new Hono<AppEnv>();

adminRoutes.use(requireAuth, requireRole("admin"));

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const loadTarget = async (id: string) => {
  const user = await findUserById(getDb(), id);
  if (!user) throw notFound("User");
  return user;
};

/**
 * Guards for changes that take admin power away from `target` (demote, ban, delete):
 * the system must keep at least one active admin, and an admin cannot do it to themselves.
 */
const assertCanRemoveAdmin = async (target: UserDoc, actorId: string) => {
  const isActiveAdmin = target.role === "admin" && !target.banned;
  if (isActiveAdmin && (await countActiveAdmins(getDb())) <= 1) {
    throw new ApiException(409, "last_admin", "At least one administrator must remain");
  }
  if (target._id.toHexString() === actorId) {
    throw new ApiException(
      409,
      "self_demotion",
      "Administrators cannot demote, ban or delete themselves",
    );
  }
};

adminRoutes.get("/users", validate("query", UserListQuery), async (c) => {
  const { q, role, page, pageSize } = c.req.valid("query");
  const filter: Filter<UserDoc> = {};
  if (role) filter.role = role;
  if (q?.trim()) {
    const rx = new RegExp(escapeRegex(q.trim()), "i");
    filter.$or = [{ email: rx }, { name: rx }];
  }
  const col = users(getDb());
  const [docs, total] = await Promise.all([
    col
      .find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .toArray(),
    col.countDocuments(filter),
  ]);
  const body: UserPage = { items: docs.map(toPublicUser), page, pageSize, total };
  return c.json(body);
});

adminRoutes.get("/users/:id", async (c) =>
  c.json(toPublicUser(await loadTarget(c.req.param("id")))),
);

adminRoutes.patch("/users/:id", validate("json", AdminUpdateUserInput), async (c) => {
  const input = c.req.valid("json");
  const target = await loadTarget(c.req.param("id"));
  const demoting = input.role === "user" && target.role === "admin";
  const banning = input.banned === true && !target.banned;
  if (demoting || banning) await assertCanRemoveAdmin(target, c.get("user")!.id);

  const db = getDb();
  const updated = await users(db).findOneAndUpdate(
    { _id: target._id },
    { $set: { ...input, updatedAt: new Date() } },
    { returnDocument: "after" },
  );
  if (!updated) throw notFound("User");
  if (banning) await revokeSessions(db, target._id);
  return c.json(toPublicUser(updated));
});

adminRoutes.delete("/users/:id", async (c) => {
  const target = await loadTarget(c.req.param("id"));
  await assertCanRemoveAdmin(target, c.get("user")!.id);
  await deleteUserData(getDb(), target);
  return c.body(null, 204);
});

adminRoutes.get("/stats", async (c) => {
  const col = users(getDb());
  const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const [total, admins, banned, last7d, zones, observations, lastLoad] = await Promise.all([
    col.countDocuments(),
    col.countDocuments({ role: "admin" }),
    col.countDocuments({ banned: true }),
    col.countDocuments({ createdAt: { $gte: since } }),
    geodata().countDocuments(),
    priceSeries().estimatedDocumentCount(),
    etlRuns().findOne({ _id: LAST_LOAD_ID }),
  ]);
  const body: AdminStats = {
    users: { total, admins, banned, last7d },
    data: { zones, observations, lastLoadAt: lastLoad?.loadedAt.toISOString() ?? null },
  };
  return c.json(body);
});
