import type { SessionInfo } from "@viviendaencrisis/shared";
import { requireSession } from "./session";

/**
 * Admin guard: anonymous visitors are redirected to `/login?next=<path>`; signed-in non-admins get
 * `null` so the page can render a 403 view. The API enforces the role again on every admin endpoint.
 */
export async function requireAdmin(nextPath: string): Promise<SessionInfo | null> {
  const session = await requireSession(nextPath);
  return session.user.role === "admin" ? session : null;
}
