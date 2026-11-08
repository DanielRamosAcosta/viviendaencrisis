import { ObjectId, type Db } from "mongodb";
import type { PublicUser, UserRole } from "@viviendaencrisis/shared";

/** Shape of Better Auth's `user` collection (MongoDB adapter) plus our additional fields. */
export interface UserDoc {
  _id: ObjectId;
  email: string;
  name?: string | null;
  emailVerified?: boolean;
  role?: UserRole | null;
  banned?: boolean | null;
  createdAt: Date;
  updatedAt: Date;
}

export const users = (db: Db) => db.collection<UserDoc>("user");

export const toObjectId = (id: string): ObjectId | null =>
  ObjectId.isValid(id) && id.length === 24 ? new ObjectId(id) : null;

export const findUserById = async (db: Db, id: string): Promise<UserDoc | null> => {
  const _id = toObjectId(id);
  return _id ? users(db).findOne({ _id }) : null;
};

export const toPublicUser = (u: UserDoc): PublicUser => ({
  id: u._id.toHexString(),
  email: u.email,
  name: u.name ?? "",
  role: u.role ?? "user",
  emailVerified: Boolean(u.emailVerified),
  banned: Boolean(u.banned),
  createdAt: u.createdAt.toISOString(),
  updatedAt: u.updatedAt.toISOString(),
});

/** Better Auth's MongoDB adapter does not create indexes; createIndexes is idempotent. */
export const ensureAuthIndexes = async (db: Db) => {
  await Promise.all([
    users(db).createIndex({ email: 1 }, { unique: true }),
    db
      .collection("session")
      .createIndexes([
        { key: { token: 1 }, unique: true },
        { key: { userId: 1 } },
        { key: { expiresAt: 1 }, expireAfterSeconds: 0 },
      ]),
    db.collection("account").createIndex({ userId: 1 }),
    db
      .collection("verification")
      .createIndexes([
        { key: { identifier: 1 } },
        { key: { expiresAt: 1 }, expireAfterSeconds: 0 },
      ]),
  ]);
};

/** Admins that can still act (not banned). The system must always keep at least one. */
export const countActiveAdmins = (db: Db) =>
  users(db).countDocuments({ role: "admin", banned: { $ne: true } });

export const revokeSessions = (db: Db, userId: ObjectId) =>
  db.collection("session").deleteMany({ userId });

/**
 * Creates the user (as Better Auth would on first magic-link sign-in) or promotes the existing one
 * to admin, unbanning it. Idempotent. Used by `pnpm seed:admin <email>`.
 */
export const promoteToAdmin = async (db: Db, rawEmail: string) => {
  const email = rawEmail.trim().toLowerCase();
  const now = new Date();
  const res = await users(db).updateOne(
    { email },
    {
      $set: { role: "admin", banned: false, updatedAt: now },
      $setOnInsert: { name: "", emailVerified: false, createdAt: now },
    },
    { upsert: true },
  );
  return { email, created: res.upsertedCount === 1 };
};

/** Deletes the user and everything Better Auth stores for them. */
export const deleteUserData = async (db: Db, user: UserDoc) => {
  await revokeSessions(db, user._id);
  await db.collection("account").deleteMany({ userId: user._id });
  await users(db).deleteOne({ _id: user._id });
};
