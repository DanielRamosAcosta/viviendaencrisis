// Server-only module (uses next/headers).
import { cache } from "react";
import type { ZodType } from "zod";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { API_ROUTES, SessionInfo } from "@viviendaencrisis/shared";
import { api, ApiRequestError, type ApiOptions } from "@/lib/api";
import { loginHref } from "./next-path";

/**
 * Server-side call to the API on behalf of the current visitor: forwards the incoming
 * `cookie` header (the Better Auth session cookie) and never caches.
 */
export async function serverApi<T>(
  path: string,
  schema: ZodType<T> | null,
  opts: ApiOptions = {},
): Promise<T> {
  const cookie = (await headers()).get("cookie") ?? "";
  return api<T>(path, schema, {
    ...opts,
    cache: "no-store",
    headers: { ...(cookie ? { cookie } : {}), ...opts.headers },
  });
}

/** Current session or `null` (signed out, expired, or API unreachable). Deduplicated per request. */
export const getSession = cache(async (): Promise<SessionInfo | null> => {
  // Read the request outside the try: during prerendering headers() rejects on purpose and must propagate.
  const cookie = (await headers()).get("cookie");
  if (!cookie) return null;
  try {
    return await api(API_ROUTES.me, SessionInfo, { cache: "no-store", headers: { cookie } });
  } catch (e) {
    if (!(e instanceof ApiRequestError) || e.status !== 401) {
      console.error("[auth] session lookup failed:", e instanceof Error ? e.message : e);
    }
    return null;
  }
});

/** Signed-in session, or redirect to `/login?next=<path>`. */
export async function requireSession(nextPath: string): Promise<SessionInfo> {
  const session = await getSession();
  if (!session) redirect(loginHref(nextPath));
  return session;
}
