// cspell:ignore acceso
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ApiError, SessionInfo } from "@viviendaencrisis/shared";
import { setupAuthTestApp, WEB } from "./helpers";

let t: Awaited<ReturnType<typeof setupAuthTestApp>>;
beforeAll(async () => {
  t = await setupAuthTestApp();
}, 60_000);
afterAll(() => t.teardown());

describe("magic link sign-in", () => {
  it("sends a Spanish email, verifies the link, sets an httpOnly cookie and redirects to the web app", async () => {
    const res = await t.requestLink("ana@example.com");
    expect(res.status).toBe(200);

    const mail = t.outbox.at(-1)!;
    expect(mail.to).toBe("ana@example.com");
    expect(mail.subject).toMatch(/enlace de acceso/i);
    expect(mail.html).toContain('lang="es"');

    const link = t.lastLinkFor("ana@example.com");
    expect(link.origin).toBe("http://localhost:8080");
    expect(link.pathname).toBe("/api/auth/magic-link/verify");

    const verified = await t.verify(link);
    expect(verified.status).toBe(302);
    expect(verified.headers.get("location")).toBe(`${WEB}/account`);
    const setCookie = verified.headers.getSetCookie().find((c) => c.includes("session_token="))!;
    expect(setCookie).toMatch(/HttpOnly/i);
    expect(setCookie).toMatch(/SameSite=Lax/i);

    const me = await t.call(setCookie.split(";")[0], "/api/me");
    expect(me.status).toBe(200);
    const info = SessionInfo.parse(await me.json());
    expect(info.user).toMatchObject({
      email: "ana@example.com",
      role: "user",
      banned: false,
      emailVerified: true,
    });
    expect(new Date(info.expiresAt).getTime()).toBeGreaterThan(Date.now() + 6 * 24 * 3600 * 1000);
  });

  it("stores only a hashed token and consumes the link on first use", async () => {
    await t.requestLink("bea@example.com");
    const link = t.lastLinkFor("bea@example.com");
    const token = link.searchParams.get("token")!;
    const stored = await t.db.collection("verification").find({}).toArray();
    expect(JSON.stringify(stored)).not.toContain(token);

    expect((await t.verify(link)).status).toBe(302);
    const again = await t.verify(link);
    expect(again.headers.get("location")).toMatch(new RegExp(`^${WEB}/login\\?error=`));
    expect(
      again.headers
        .getSetCookie()
        .some((c) => /session_token=[^;]+/.test(c) && !/Max-Age=0/i.test(c)),
    ).toBe(false);
  });

  it("rejects callback URLs outside the web origins (no open redirect)", async () => {
    const res = await t.requestLink("eve@example.com", {
      callbackURL: "https://evil.example/steal",
    });
    expect(res.status).toBe(403);
    expect(t.outbox.some((m) => m.to === "eve@example.com")).toBe(false);
    const err = await t.requestLink("eve@example.com", {
      errorCallbackURL: "https://evil.example/",
    });
    expect(err.status).toBe(403);

    // a tampered link pointing elsewhere does not redirect off-site either
    await t.requestLink("eve@example.com");
    const link = t.lastLinkFor("eve@example.com");
    link.searchParams.set("callbackURL", "https://evil.example/steal");
    const res2 = await t.verify(link);
    expect(res2.headers.get("location") ?? "").not.toContain("evil.example");
  });

  it("defaults callbacks to the web app when omitted", async () => {
    const res = await t.app.request("/api/auth/sign-in/magic-link", {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: WEB },
      body: JSON.stringify({ email: "dani@example.com" }),
    });
    expect(res.status).toBe(200);
    const verified = await t.verify(t.lastLinkFor("dani@example.com"));
    expect(verified.headers.get("location")).toBe(`${WEB}/account`);
  });

  it("answers 401 with the error envelope without a session", async () => {
    const res = await t.call(null, "/api/me");
    expect(res.status).toBe(401);
    expect(ApiError.parse(await res.json()).error.code).toBe("unauthorized");
  });

  it("signs out", async () => {
    const cookie = await t.signIn("out@example.com");
    const res = await t.call(cookie, "/api/auth/sign-out", { method: "POST", body: {} });
    expect(res.status).toBe(200);
    expect((await t.call(cookie, "/api/me")).status).toBe(401);
  });

  it("allows credentialed CORS from the web origin only", async () => {
    const ok = await t.app.request("/api/me", {
      method: "OPTIONS",
      headers: { Origin: WEB, "Access-Control-Request-Method": "GET" },
    });
    expect(ok.headers.get("access-control-allow-origin")).toBe(WEB);
    expect(ok.headers.get("access-control-allow-credentials")).toBe("true");
    const bad = await t.app.request("/api/me", {
      method: "OPTIONS",
      headers: { Origin: "https://evil.example", "Access-Control-Request-Method": "GET" },
    });
    expect(bad.headers.get("access-control-allow-origin")).not.toBe("https://evil.example");
  });
});
