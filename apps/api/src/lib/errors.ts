import * as Sentry from "@sentry/node";
import type { Context } from "hono";
import { HTTPException } from "hono/http-exception";
import type { ContentfulStatusCode } from "hono/utils/http-status";
import { ZodError } from "zod";

export class ApiException extends HTTPException {
  constructor(
    status: ContentfulStatusCode,
    public code: string,
    message: string,
    public details?: unknown,
  ) {
    super(status, { message });
  }
}

export const notFound = (what = "Resource") =>
  new ApiException(404, "not_found", `${what} not found`);

/** Converts any thrown error into the shared ApiError envelope. */
export const errorHandler = (err: Error, c: Context) => {
  if (err instanceof ApiException) {
    return c.json(
      { error: { code: err.code, message: err.message, details: err.details } },
      err.status,
    );
  }
  if (err instanceof ZodError) {
    return c.json(
      { error: { code: "validation_error", message: "Invalid input", details: err.issues } },
      400,
    );
  }
  if (err instanceof HTTPException) {
    return c.json({ error: { code: "http_error", message: err.message } }, err.status);
  }
  // Unexpected errors only: expected 4xx are handled above and are not reported
  Sentry.captureException(err);
  console.error(err);
  return c.json({ error: { code: "internal_error", message: "Internal server error" } }, 500);
};
