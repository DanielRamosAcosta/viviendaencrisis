import type { Locator, Page } from "@playwright/test";
import { BasePage } from "./base.page";

/** /prices/affordability: rent burden / years of income ranked bars with the 30 % threshold. */
export class AffordabilityPage extends BasePage {
  readonly path = "/prices/affordability";
  readonly chart: Locator;
  readonly methodologyLink: Locator;

  constructor(page: Page) {
    super(page);
    this.chart = page.getByRole("img", { name: /Gráfico de barras ordenado/ });
    this.methodologyLink = this.main.getByRole("link", { name: "Fuentes y metodología" });
  }

  open(query = "") {
    return this.page.goto(`${this.path}${query}`);
  }

  option(label: string | RegExp): Locator {
    return this.page.getByRole("radio", { name: label });
  }
}
