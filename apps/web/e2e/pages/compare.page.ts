import type { Locator, Page } from "@playwright/test";
import { BasePage } from "./base.page";

/** /prices/compare: €/m² bars, base-100 relative chart and YoY table. */
export class ComparePage extends BasePage {
  readonly path = "/prices/compare";
  readonly relativeChart: Locator;
  readonly baseYear: Locator;
  readonly yoyTable: Locator;

  constructor(page: Page) {
    super(page);
    this.relativeChart = page.getByRole("img", { name: /Evolución relativa/ });
    this.baseYear = page.getByLabel("Año base (= 100)");
    this.yoyTable = page.getByRole("table", { name: "Variación interanual" });
  }

  open(query = "") {
    return this.page.goto(`${this.path}${query}`);
  }
}
