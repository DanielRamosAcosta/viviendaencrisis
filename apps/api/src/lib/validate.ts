import { zValidator } from "@hono/zod-validator";
import type { ZodType } from "zod";
import { ApiException } from "./errors";

type Target = "json" | "query" | "param";

/** zValidator that answers with the shared ApiError envelope. */
export const validate = <T extends ZodType>(target: Target, schema: T) =>
  zValidator(target, schema, (result) => {
    if (!result.success) {
      throw new ApiException(400, "validation_error", "Invalid input", result.error.issues);
    }
  });
