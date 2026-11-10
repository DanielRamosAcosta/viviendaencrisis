import type { Page } from "@playwright/test";
import { BasePage } from "./base.page";

/** Generic POM for screens that only need the shared layout (smoke checks, placeholders). */
export class RoutePage extends BasePage {
  constructor(
    page: Page,
    readonly path: string,
  ) {
    super(page);
  }
}
