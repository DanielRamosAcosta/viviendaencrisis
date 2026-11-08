import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../../src/app";
import { loadEnv } from "../../src/env";
import { setupAuthTestApp } from "./helpers";

let t: Awaited<ReturnType<typeof setupAuthTestApp>>;
beforeAll(async () => {
  t = await setupAuthTestApp();
}, 60_000);
afterAll(() => t.teardown());

describe("production session cookie", () => {
  it("is Secure, httpOnly, SameSite=Lax and shared with the parent domain", async () => {
    const env = loadEnv({
      NODE_ENV: "production",
      BETTER_AUTH_SECRET: "prod-like-secret-prod-like-secret-1234",
      API_PUBLIC_URL: "https://api.viviendaencrisis.com",
      WEB_PUBLIC_URL: "https://viviendaencrisis.com",
      COOKIE_DOMAIN: "viviendaencrisis.com",
    });
    const app = createApp(env);
    const web = "https://www.viviendaencrisis.com";
    const res = await app.request("https://api.viviendaencrisis.com/api/auth/sign-in/magic-link", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: web,
        "X-Forwarded-For": "203.0.113.7",
      },
      body: JSON.stringify({ email: "prod@example.com", callbackURL: `${web}/account` }),
    });
    expect(res.status).toBe(200);
    const link = t.lastLinkFor("prod@example.com");
    expect(link.origin).toBe("https://api.viviendaencrisis.com");

    const verified = await app.request(link.toString(), {
      headers: { "X-Forwarded-For": "203.0.113.7" },
    });
    expect(verified.headers.get("location")).toBe(`${web}/account`);
    const cookie = verified.headers.getSetCookie().find((c) => c.includes("session_token="))!;
    expect(cookie).toMatch(/^__Secure-/);
    expect(cookie).toMatch(/; Secure/i);
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Lax/i);
    expect(cookie).toMatch(/Domain=\.?viviendaencrisis\.com/i);
  });
});
