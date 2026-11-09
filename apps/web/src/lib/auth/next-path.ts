/** Fallback landing page after signing in. */
export const DEFAULT_NEXT = "/account";

/**
 * Sanitises a `?next=` value so it can only point to an internal path (no open redirects):
 * must start with a single "/", no protocol-relative ("//") or backslash tricks, no control chars.
 */
export function safeNextPath(value: unknown): string {
  if (typeof value !== "string" || value.length === 0 || value.length > 200) return DEFAULT_NEXT;
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return DEFAULT_NEXT;
  if (/[\u0000-\u001f\u007f]/.test(value)) return DEFAULT_NEXT;
  if (value.startsWith("/login")) return DEFAULT_NEXT;
  return value;
}

/** `/login?next=<path>` for a protected page. */
export const loginHref = (next: string) => `/login?next=${encodeURIComponent(safeNextPath(next))}`;
