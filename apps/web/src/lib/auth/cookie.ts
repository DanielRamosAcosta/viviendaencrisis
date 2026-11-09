/** Better Auth session cookie (`__Secure-` prefixed when served over HTTPS). Presence only, never trusted. */
const SESSION_COOKIES = ["better-auth.session_token", "__Secure-better-auth.session_token"];

export const hasSessionCookie = (names: string[]) => names.some((n) => SESSION_COOKIES.includes(n));
