import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { AdminStats, ApiError, PublicUser, UserPage } from "@viviendaencrisis/shared";
import { setupAuthTestApp } from "../auth/helpers";

let t: Awaited<ReturnType<typeof setupAuthTestApp>>;
let admin: string;
let user: string;
const idOf = async (email: string) =>
  (await t.db.collection("user").findOne({ email }))!._id.toHexString();
const errorCode = async (res: Response) => ApiError.parse(await res.json()).error.code;

beforeAll(async () => {
  t = await setupAuthTestApp();
  admin = await t.signIn("admin@example.com");
  await t.promote("admin@example.com");
  user = await t.signIn("user@example.com");
  await t.db.collection("geodata").insertMany([{ code: "28" }, { code: "08" }]);
  await t.db.collection("price_series").insertOne({ code: "28" });
}, 60_000);
afterAll(() => t.teardown());

describe("admin guards", () => {
  it("401 without session, 403 for non-admins", async () => {
    expect((await t.call(null, "/api/admin/users")).status).toBe(401);
    const res = await t.call(user, "/api/admin/users");
    expect(res.status).toBe(403);
    expect(await errorCode(res)).toBe("forbidden");
  });
});

describe("admin user management", () => {
  it("lists users with search, role filter and pagination", async () => {
    const all = UserPage.parse(await (await t.call(admin, "/api/admin/users?pageSize=1")).json());
    expect(all.total).toBe(2);
    expect(all.items).toHaveLength(1);

    const admins = UserPage.parse(
      await (await t.call(admin, "/api/admin/users?role=admin")).json(),
    );
    expect(admins.items.map((u) => u.email)).toEqual(["admin@example.com"]);

    const search = UserPage.parse(await (await t.call(admin, "/api/admin/users?q=USER%40")).json());
    expect(search.items.map((u) => u.email)).toEqual(["user@example.com"]);

    const regex = UserPage.parse(await (await t.call(admin, "/api/admin/users?q=.*")).json());
    expect(regex.total).toBe(0);
  });

  it("gets a user by id, 404 for unknown or malformed ids", async () => {
    const res = await t.call(admin, `/api/admin/users/${await idOf("user@example.com")}`);
    expect(PublicUser.parse(await res.json()).email).toBe("user@example.com");
    expect((await t.call(admin, "/api/admin/users/000000000000000000000000")).status).toBe(404);
    expect((await t.call(admin, "/api/admin/users/nope")).status).toBe(404);
  });

  it("grants and revokes the admin role", async () => {
    const id = await idOf("user@example.com");
    const granted = await t.call(admin, `/api/admin/users/${id}`, {
      method: "PATCH",
      body: { role: "admin" },
    });
    expect(PublicUser.parse(await granted.json()).role).toBe("admin");
    expect((await t.call(user, "/api/admin/stats")).status).toBe(200);

    const revoked = await t.call(admin, `/api/admin/users/${id}`, {
      method: "PATCH",
      body: { role: "user" },
    });
    expect(PublicUser.parse(await revoked.json()).role).toBe("user");
    expect((await t.call(user, "/api/admin/stats")).status).toBe(403);
  });

  it("rejects an empty update", async () => {
    const res = await t.call(admin, `/api/admin/users/${await idOf("user@example.com")}`, {
      method: "PATCH",
      body: {},
    });
    expect(res.status).toBe(400);
  });

  it("409 last_admin when the only admin demotes, bans or deletes themselves", async () => {
    const self = `/api/admin/users/${await idOf("admin@example.com")}`;
    expect(
      await errorCode(await t.call(admin, self, { method: "PATCH", body: { role: "user" } })),
    ).toBe("last_admin");
    expect(
      await errorCode(await t.call(admin, self, { method: "PATCH", body: { banned: true } })),
    ).toBe("last_admin");
    expect(await errorCode(await t.call(admin, self, { method: "DELETE" }))).toBe("last_admin");
  });

  it("409 self_demotion when another admin exists", async () => {
    const other = await t.signIn("admin2@example.com");
    await t.promote("admin2@example.com");
    const self = `/api/admin/users/${await idOf("admin@example.com")}`;
    const res = await t.call(admin, self, { method: "PATCH", body: { role: "user" } });
    expect(res.status).toBe(409);
    expect(await errorCode(res)).toBe("self_demotion");
    expect(await errorCode(await t.call(admin, self, { method: "DELETE" }))).toBe("self_demotion");

    // ...but they can demote the other admin
    const demoted = await t.call(admin, `/api/admin/users/${await idOf("admin2@example.com")}`, {
      method: "PATCH",
      body: { role: "user" },
    });
    expect(demoted.status).toBe(200);
    expect((await t.call(other, "/api/admin/users")).status).toBe(403);
  });

  it("ban revokes sessions and blocks new sign-ins; unban restores access", async () => {
    const victim = await t.signIn("banned@example.com");
    const id = await idOf("banned@example.com");
    const res = await t.call(admin, `/api/admin/users/${id}`, {
      method: "PATCH",
      body: { banned: true },
    });
    expect(PublicUser.parse(await res.json()).banned).toBe(true);
    expect((await t.call(victim, "/api/me")).status).toBe(401);

    await t.requestLink("banned@example.com");
    const verified = await t.verify(t.lastLinkFor("banned@example.com"));
    expect(
      verified.headers
        .getSetCookie()
        .some((c) => /session_token=[^;]+/.test(c) && !/Max-Age=0/i.test(c)),
    ).toBe(false);

    await t.call(admin, `/api/admin/users/${id}`, { method: "PATCH", body: { banned: false } });
    const again = await t.signIn("banned@example.com");
    expect((await t.call(again, "/api/me")).status).toBe(200);
  });

  it("deletes another user", async () => {
    await t.signIn("delete-me@example.com");
    const id = await idOf("delete-me@example.com");
    expect((await t.call(admin, `/api/admin/users/${id}`, { method: "DELETE" })).status).toBe(204);
    expect((await t.call(admin, `/api/admin/users/${id}`)).status).toBe(404);
  });

  it("reports stats", async () => {
    const stats = AdminStats.parse(await (await t.call(admin, "/api/admin/stats")).json());
    expect(stats.users.admins).toBe(1);
    expect(stats.users.total).toBe(stats.users.last7d);
    expect(stats.data).toEqual({ zones: 2, observations: 1, lastLoadAt: null });
  });

  it("reports the last ETL load recorded in etl_runs", async () => {
    const loadedAt = new Date("2026-12-05T18:30:00.000Z");
    await t.db
      .collection<{ _id: string; loadedAt: Date; geodata: number; priceSeries: number }>("etl_runs")
      .insertOne({ _id: "last_load", loadedAt, geodata: 2, priceSeries: 1 });
    const stats = AdminStats.parse(await (await t.call(admin, "/api/admin/stats")).json());
    expect(stats.data.lastLoadAt).toBe(loadedAt.toISOString());
  });
});
