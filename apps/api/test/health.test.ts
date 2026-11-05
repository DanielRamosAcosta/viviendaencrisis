import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { setupTestApp } from "./helpers";

let ctx: Awaited<ReturnType<typeof setupTestApp>>;
beforeAll(async () => {
  ctx = await setupTestApp();
}, 60_000);
afterAll(() => ctx.teardown());

describe("GET /api/health", () => {
  it("reports db ok", async () => {
    const res = await ctx.app.request("/api/health");
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: "ok", db: "ok" });
  });
  it("returns envelope on unknown route", async () => {
    const res = await ctx.app.request("/api/nope");
    expect(res.status).toBe(404);
    expect((await res.json()).error.code).toBe("not_found");
  });
});
