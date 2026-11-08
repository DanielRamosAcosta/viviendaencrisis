import { setEmailSender, type EmailMessage } from "../../src/auth/email";
import { setupTestApp } from "../helpers";

export const WEB = "http://localhost:3000";

/** Test app whose outgoing emails are captured in memory (no real email is ever sent). */
export const setupAuthTestApp = async () => {
  const ctx = await setupTestApp();
  const outbox: EmailMessage[] = [];
  setEmailSender(async (m) => {
    outbox.push(m);
  });

  const lastLinkFor = (email: string) => {
    const mail = outbox.findLast((m) => m.to === email);
    const url = mail?.text.match(/https?:\/\/\S+/)?.[0];
    if (!url) throw new Error(`No magic link sent to ${email}`);
    return new URL(url);
  };

  const requestLink = (email: string, body: Record<string, unknown> = {}) =>
    ctx.app.request("/api/auth/sign-in/magic-link", {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: WEB },
      body: JSON.stringify({ email, callbackURL: `${WEB}/account`, ...body }),
    });

  const verify = (link: URL) => ctx.app.request(link.pathname + link.search);

  /** Full magic link sign-in; returns the Cookie header value for subsequent requests. */
  const signIn = async (email: string) => {
    const res = await requestLink(email);
    if (res.status !== 200)
      throw new Error(`magic link request failed: ${res.status} ${await res.text()}`);
    const verified = await verify(lastLinkFor(email));
    const cookie = verified.headers
      .getSetCookie()
      .map((c) => c.split(";")[0]!)
      .find((c) => c.includes("session_token="));
    if (!cookie) throw new Error(`no session cookie (status ${verified.status})`);
    return cookie;
  };

  const promote = (email: string) =>
    ctx.db.collection("user").updateOne({ email }, { $set: { role: "admin" } });

  const call = (
    cookie: string | null,
    path: string,
    init: { method?: string; body?: unknown } = {},
  ) =>
    ctx.app.request(path, {
      method: init.method ?? "GET",
      headers: {
        Origin: WEB,
        ...(cookie ? { Cookie: cookie } : {}),
        ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}),
      },
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
    });

  const teardown = async () => {
    setEmailSender(null);
    await ctx.teardown();
  };

  return { ...ctx, outbox, lastLinkFor, requestLink, verify, signIn, promote, call, teardown };
};
