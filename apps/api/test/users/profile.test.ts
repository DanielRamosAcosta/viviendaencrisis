import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ApiError, PublicUser } from "@viviendaencrisis/shared";
import { setupAuthTestApp } from "../auth/helpers";

let t: Awaited<ReturnType<typeof setupAuthTestApp>>;
beforeAll(async () => {
  t = await setupAuthTestApp();
}, 60_000);
afterAll(() => t.teardown());

describe("current user profile", () => {
  it("updates the display name (validated)", async () => {
    const cookie = await t.signIn("carla@example.com");
    const bad = await t.call(cookie, "/api/users/me", { method: "PATCH", body: { name: "x" } });
    expect(bad.status).toBe(400);
    expect(ApiError.parse(await bad.json()).error.code).toBe("validation_error");

    const res = await t.call(cookie, "/api/users/me", {
      method: "PATCH",
      body: { name: "  Carla Ruiz " },
    });
    expect(res.status).toBe(200);
    expect(PublicUser.parse(await res.json()).name).toBe("Carla Ruiz");
  });

  it("cannot escalate its own role through the profile or Better Auth endpoints", async () => {
    const cookie = await t.signIn("mallory@example.com");
    await t.call(cookie, "/api/users/me", {
      method: "PATCH",
      body: { name: "Mallory", role: "admin" },
    });
    await t.call(cookie, "/api/auth/update-user", {
      method: "POST",
      body: { role: "admin", banned: false },
    });
    const me = await (await t.call(cookie, "/api/me")).json();
    expect(me.user.role).toBe("user");
  });

  it("requires a session", async () => {
    expect(
      (await t.call(null, "/api/users/me", { method: "PATCH", body: { name: "Nobody" } })).status,
    ).toBe(401);
    expect((await t.call(null, "/api/users/me", { method: "DELETE" })).status).toBe(401);
  });

  it("deletes the account with its sessions and accounts", async () => {
    const cookie = await t.signIn("gone@example.com");
    const user = await t.db.collection("user").findOne({ email: "gone@example.com" });
    expect(await t.db.collection("session").countDocuments({ userId: user!._id })).toBe(1);
    // magic link creates no `account` row; accounts are still purged in case other providers are added
    await t.db.collection("account").insertOne({ userId: user!._id, providerId: "test" });
    const res = await t.call(cookie, "/api/users/me", { method: "DELETE" });
    expect(res.status).toBe(204);
    expect(await t.db.collection("user").countDocuments({ _id: user!._id })).toBe(0);
    expect(await t.db.collection("session").countDocuments({ userId: user!._id })).toBe(0);
    expect(await t.db.collection("account").countDocuments({ userId: user!._id })).toBe(0);
    expect((await t.call(cookie, "/api/me")).status).toBe(401);
  });

  it("refuses to delete the last admin account", async () => {
    const cookie = await t.signIn("solo-admin@example.com");
    await t.promote("solo-admin@example.com");
    const res = await t.call(cookie, "/api/users/me", { method: "DELETE" });
    expect(res.status).toBe(409);
    expect(ApiError.parse(await res.json()).error.code).toBe("last_admin");
  });
});
