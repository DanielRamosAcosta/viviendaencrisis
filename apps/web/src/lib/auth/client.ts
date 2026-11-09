"use client";

import { createAuthClient } from "better-auth/react";
import { magicLinkClient } from "better-auth/client/plugins";
import { apiBaseUrl } from "@/lib/api";

/**
 * Better Auth browser client. Talks to the API (`/api/auth/*`); the session lives in an
 * httpOnly cookie set by the API, so nothing is ever stored in localStorage.
 */
export const authClient = createAuthClient({
  baseURL: apiBaseUrl(),
  basePath: "/api/auth",
  plugins: [magicLinkClient()],
  fetchOptions: { credentials: "include" },
});
