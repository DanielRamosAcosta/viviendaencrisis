import type { Context, MiddlewareHandler } from "hono";
import type { UserRole } from "@viviendaencrisis/shared";
import type { AppEnv } from "../types";
import { ApiException } from "../lib/errors";
import { getAuth } from "../auth/auth";

/**
 * Resolves the Better Auth session from the request cookie (401 if missing/expired, 403 if banned).
 * Forwards any refreshed session cookie (sliding expiration) to the response.
 */
export const resolveSession = async (c: Context<AppEnv>) => {
  const { headers, response: session } = await getAuth(c.get("env")).api.getSession({
    headers: c.req.raw.headers,
    returnHeaders: true,
  });
  for (const cookie of headers.getSetCookie()) c.header("Set-Cookie", cookie, { append: true });
  if (!session) throw new ApiException(401, "unauthorized", "Authentication required");
  if (session.user.banned) throw new ApiException(403, "banned", "This account has been suspended");
  return session;
};

export const requireAuth: MiddlewareHandler<AppEnv> = async (c, next) => {
  const { user } = await resolveSession(c);
  c.set("user", {
    id: user.id,
    email: user.email,
    name: user.name ?? "",
    role: user.role === "admin" ? "admin" : "user",
  });
  await next();
};

/** Use after requireAuth. */
export const requireRole =
  (role: UserRole): MiddlewareHandler<AppEnv> =>
  async (c, next) => {
    if (c.get("user")?.role !== role)
      throw new ApiException(403, "forbidden", "Insufficient permissions");
    await next();
  };
