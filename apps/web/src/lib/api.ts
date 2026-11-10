import type { ZodType } from "zod";
import { ApiError } from "@viviendaencrisis/shared";

/** Base URL: server components use API_URL (internal), the browser uses NEXT_PUBLIC_API_URL. */
export const apiBaseUrl = (): string =>
  (typeof window === "undefined" ? process.env.API_URL : undefined) ??
  process.env.NEXT_PUBLIC_API_URL ??
  "http://localhost:8080";

export class ApiRequestError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: unknown,
  ) {
    super(message);
  }
}

type Query = Record<string, string | number | boolean | string[] | undefined | null>;

export interface ApiOptions extends Omit<RequestInit, "body" | "headers"> {
  headers?: Record<string, string>;
  query?: Query;
  body?: unknown;
  token?: string | null;
}

const toSearch = (query?: Query) => {
  if (!query) return "";
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) {
    if (v === undefined || v === null || v === "") continue;
    p.set(k, Array.isArray(v) ? v.join(",") : String(v));
  }
  const s = p.toString();
  return s ? `?${s}` : "";
};

/**
 * Typed fetch against the Hono API. Validates the response with the shared Zod schema.
 * Usage: `await api("/api/prices/series", Series.array(), { query: { geo: ["CA13"], indicator: "rent" } })`
 */
export async function api<T>(
  path: string,
  schema: ZodType<T> | null,
  opts: ApiOptions = {},
): Promise<T> {
  const { query, body, token, headers, ...init } = opts;
  const res = await fetch(`${apiBaseUrl()}${path}${toSearch(query)}`, {
    ...init,
    headers: {
      Accept: "application/json",
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    const parsed = ApiError.safeParse(await res.json().catch(() => null));
    if (parsed.success) {
      const e = parsed.data.error;
      throw new ApiRequestError(res.status, e.code, e.message, e.details);
    }
    throw new ApiRequestError(res.status, "http_error", res.statusText);
  }
  if (res.status === 204 || schema === null) return undefined as T;
  return schema.parse(await res.json());
}
