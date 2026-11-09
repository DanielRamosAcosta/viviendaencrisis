import type { Locator, Page } from "@playwright/test";

/** Page object for /admin/users. */
export class AdminUsersPage {
  readonly search: Locator;
  readonly role: Locator;
  readonly submitSearch: Locator;
  readonly table: Locator;
  readonly dialog: Locator;
  readonly status: Locator;

  constructor(readonly page: Page) {
    this.search = page.getByLabel("Buscar por nombre o correo");
    this.role = page.getByLabel("Rol");
    this.submitSearch = page.getByRole("button", { name: "Buscar" });
    this.table = page.getByRole("table");
    this.dialog = page.getByRole("dialog");
    this.status = page.getByRole("status");
  }

  async goto(query = "") {
    await this.page.goto(`/admin/users${query}`);
  }

  row(name: string | RegExp) {
    return this.table.getByRole("row", { name });
  }

  async act(rowName: string | RegExp, action: string) {
    await this.row(rowName).getByRole("button", { name: action }).click();
    await this.dialog.getByRole("button", { name: action }).click();
  }
}
