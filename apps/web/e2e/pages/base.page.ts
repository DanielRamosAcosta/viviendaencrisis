import type { Locator, Page } from "@playwright/test";

/**
 * Base Page Object: shared layout (navbar, main, footer) for every screen.
 * Screen POMs extend it, set `path`, and expose locators by role/label only.
 */
export abstract class BasePage {
  abstract readonly path: string;

  readonly navigation: Locator;
  readonly main: Locator;
  readonly footer: Locator;

  constructor(readonly page: Page) {
    this.navigation = page.getByRole("navigation").first();
    this.main = page.getByRole("main");
    this.footer = page.getByRole("contentinfo");
  }

  async goto() {
    return this.page.goto(this.path);
  }

  heading(name?: string | RegExp): Locator {
    return this.page.getByRole("heading", { level: 1, name });
  }

  navLink(name: string | RegExp): Locator {
    return this.navigation.getByRole("link", { name });
  }
}
