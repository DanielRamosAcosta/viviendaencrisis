import type { MiddlewareHandler } from "hono";
import type { UserRole } from "@viviendaencrisis/shared";
import type { AppEnv } from "../types";
import { ApiException } from "../lib/errors";

/**
 * requireAuth / requireRole are implemented by the API-AUTH stream (VC-0017).
 * Signature is fixed so other routes can already depend on it.
 */
export const requireAuth: MiddlewareHandler<AppEnv> = async () => {
  throw new ApiException(501, "not_implemented", "Auth not implemented yet");
};

export const requireRole =
  (_role: UserRole): MiddlewareHandler<AppEnv> =>
  async () => {
    throw new ApiException(501, "not_implemented", "Auth not implemented yet");
  };
