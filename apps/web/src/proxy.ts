import { NextResponse, type NextRequest } from "next/server";
import { hasSessionCookie } from "@/lib/auth/cookie";
import { loginHref } from "@/lib/auth/next-path";

/**
 * Optimistic auth gate (WEB-AUTH, VC-0017): visitors without a session cookie get a real 307 to
 * /login?next=… before any rendering. Pages still verify the session (and role) against the API.
 */
export function proxy(request: NextRequest) {
  if (hasSessionCookie(request.cookies.getAll().map((c) => c.name))) return NextResponse.next();
  const { pathname, search } = request.nextUrl;
  return NextResponse.redirect(new URL(loginHref(`${pathname}${search}`), request.url));
}

export const config = {
  matcher: ["/account/:path*", "/admin/:path*"],
};
