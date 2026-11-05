import type { JwtClaims } from "@viviendaencrisis/shared";
import type { Env } from "./env";

/** Hono generic env: `c.get("user")` is set by the auth middleware on protected routes. */
export interface AppEnv {
  Variables: {
    env: Env;
    user?: JwtClaims;
  };
}
