"use client";

import { useEffect, useState } from "react";
import { API_ROUTES, SessionInfo } from "@viviendaencrisis/shared";
import { api } from "@/lib/api";

export type ClientSession =
  | { status: "loading" }
  | { status: "anonymous" }
  | { status: "authenticated"; session: SessionInfo };

/** Browser-side session lookup (GET /api/me with the httpOnly cookie). Network errors count as anonymous. */
export function useSession(): ClientSession {
  const [state, setState] = useState<ClientSession>({ status: "loading" });
  useEffect(() => {
    const ctrl = new AbortController();
    api(API_ROUTES.me, SessionInfo, { credentials: "include", signal: ctrl.signal })
      .then((session) => setState({ status: "authenticated", session }))
      .catch(() => {
        if (!ctrl.signal.aborted) setState({ status: "anonymous" });
      });
    return () => ctrl.abort();
  }, []);
  return state;
}
