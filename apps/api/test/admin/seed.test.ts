import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { SessionInfo } from "@viviendaencrisis/shared";
import { promoteToAdmin } from "../../src/auth/users";
import { setupAuthTestApp } from "../auth/helpers";

let t: Awaited<ReturnType<typeof setupAuthTestApp>>;
beforeAll(async () => {
  t = await setupAuthTestApp();
}, 60_000);
afterAll(() => t.teardown());

describe("seed:admin", () => {
  it("creates a new admin that can then sign in with a magic link", async () => {
    expect(await promoteToAdmin(t.db, " Root@Example.com ")).toEqual({
      email: "root@example.com",
      created: true,
    });
    const cookie = await t.signIn("root@example.com");
    const info = SessionInfo.parse(await (await t.call(cookie, "/api/me")).json());
    expect(info.user.role).toBe("admin");
    expect(await t.db.collection("user").countDocuments({ email: "root@example.com" })).toBe(1);
  });

  it("promotes an existing user and is idempotent", async () => {
    await t.signIn("later@example.com");
    expect((await promoteToAdmin(t.db, "later@example.com")).created).toBe(false);
    expect((await promoteToAdmin(t.db, "later@example.com")).created).toBe(false);
    expect(
      await t.db.collection("user").countDocuments({ email: "later@example.com", role: "admin" }),
    ).toBe(1);
  });
});
