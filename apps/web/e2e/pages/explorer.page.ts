import { expect, type Locator, type Page } from "@playwright/test";
import { BasePage } from "./base.page";

/** Page object for /data/explorer. */
export class ExplorerPage extends BasePage {
  readonly path = "/data/explorer";
  readonly search: Locator;
  readonly nearMe: Locator;
  readonly card: Locator;

  constructor(page: Page) {
    super(page);
    this.search = page.getByRole("combobox", { name: "Buscar municipio" });
    this.nearMe = page.getByRole("button", { name: "Usar mi ubicación" });
    this.card = page.getByRole("article");
  }

  async open(query = "") {
    await this.page.goto(`${this.path}${query}`);
    await expect(this.heading("Explorador por municipio")).toBeVisible();
  }

  async searchAndPick(text: string, option: string) {
    await this.search.fill(text);
    await expect(this.page.getByRole("option", { name: new RegExp(option) })).toBeVisible();
    await this.search.press("ArrowDown");
    await this.search.press("Enter");
  }

  cardTitle(name: string) {
    return this.card.getByRole("heading", { level: 2, name });
  }
}
