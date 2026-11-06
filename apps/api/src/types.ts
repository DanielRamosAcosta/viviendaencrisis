import type { UserRole } from "@viviendaencrisis/shared";
import type { Env } from "./env";

/** Authenticated user resolved from the Better Auth session cookie (set by requireAuth). */
export interface SessionUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
}

/** Hono generic env: `c.get("user")` is set by the auth middleware on protected routes. */
export interface AppEnv {
  Variables: {
    env: Env;
    user?: SessionUser;
  };
}
