import type { Locator, Page } from "@playwright/test";

/** Page object for /account. */
export class AccountPage {
  readonly heading: Locator;
  readonly name: Locator;
  readonly save: Locator;
  readonly deleteAccount: Locator;
  readonly dialog: Locator;

  constructor(readonly page: Page) {
    this.heading = page.getByRole("heading", { level: 1, name: "Mi cuenta" });
    this.name = page.getByLabel("Nombre visible");
    this.save = page.getByRole("button", { name: "Guardar cambios" });
    this.deleteAccount = page.getByRole("button", { name: "Eliminar mi cuenta" });
    this.dialog = page.getByRole("dialog");
  }

  async goto() {
    await this.page.goto("/account");
  }
}
