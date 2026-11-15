import type { Locator, Page } from "@playwright/test";
import { BasePage } from "./base.page";

/** /prices/evolution: zone picker, indicator, period range and the line chart. */
export class EvolutionPage extends BasePage {
  readonly path = "/prices/evolution";
  readonly zoneInput: Locator;
  readonly selectedZones: Locator;
  readonly chart: Locator;
  readonly dataDetails: Locator;

  constructor(page: Page) {
    super(page);
    this.zoneInput = page.getByRole("combobox", { name: "Zonas" });
    this.selectedZones = page
      .getByRole("list", { name: "Zonas seleccionadas" })
      .getByRole("listitem");
    this.chart = page.getByRole("img", { name: /Gráfico de líneas/ });
    this.dataDetails = page.getByText("Ver los datos del gráfico en una tabla");
  }

  open(query = "") {
    return this.page.goto(`${this.path}${query}`);
  }

  measure(label: string | RegExp): Locator {
    return this.page.getByRole("radio", { name: label });
  }

  async addZone(search: string, option: string | RegExp) {
    await this.zoneInput.fill(search);
    await this.page.getByRole("option", { name: option }).click();
  }

  removeZone(name: string): Locator {
    return this.page.getByRole("button", { name: `Quitar ${name}` });
  }
}
