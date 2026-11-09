import { ApiRequestError } from "@/lib/api";

const KNOWN = new Set(["last_admin", "self_demotion"]);

/** Maps any thrown value to a key under the namespace's `errors.*` messages. */
export function errorKey(
  e: unknown,
):
  | "last_admin"
  | "self_demotion"
  | "unauthorized"
  | "forbidden"
  | "notFound"
  | "validation"
  | "generic" {
  if (e instanceof ApiRequestError) {
    if (KNOWN.has(e.code)) return e.code as "last_admin" | "self_demotion";
    if (e.status === 401) return "unauthorized";
    if (e.status === 403) return "forbidden";
    if (e.status === 404) return "notFound";
    if (e.status === 400 || e.status === 422) return "validation";
  }
  return "generic";
}

/** Magic-link verify errors arrive as `?error=EXPIRED_TOKEN|INVALID_TOKEN|...`. */
export function magicLinkErrorKey(
  code: string | undefined,
): "expired" | "invalid" | "generic" | null {
  if (!code) return null;
  const c = code.toUpperCase();
  if (c.includes("EXPIRED")) return "expired";
  if (c.includes("INVALID")) return "invalid";
  return "generic";
}
