import type { Locator, Page } from "@playwright/test";
import { BasePage } from "./base.page";

/**
 * /prices/affordability: "rent vs income" base-100 panels per zone, rent-burden trend, methodology note,
 * and the ranked bars (rent burden / years of income) with the 30 % threshold.
 */
export class AffordabilityPage extends BasePage {
  readonly path = "/prices/affordability";
  readonly chart: Locator;
  readonly methodologyLink: Locator;
  readonly trendForm: Locator;
  readonly zoneInput: Locator;
  readonly selectedZones: Locator;
  readonly trendCharts: Locator;
  readonly effortChart: Locator;
  readonly trendDataDetails: Locator;
  readonly methodologyNote: Locator;
  readonly trendMethodologyLink: Locator;

  constructor(page: Page) {
    super(page);
    this.chart = page.getByRole("img", { name: /Gráfico de barras ordenado/ });
    this.methodologyLink = this.main.getByRole("link", { name: "Fuentes y metodología" });
    this.trendForm = page.getByRole("form", { name: /evolución del alquiler y los ingresos/ });
    this.zoneInput = this.trendForm.getByRole("combobox", { name: "Zonas" });
    this.selectedZones = this.trendForm
      .getByRole("list", { name: "Zonas seleccionadas" })
      .getByRole("listitem");
    this.trendCharts = page.getByRole("img", { name: /índices base 100/ });
    this.effortChart = page.getByRole("img", {
      name: /esfuerzo del alquiler sobre los ingresos por año/,
    });
    this.trendDataDetails = page
      .getByRole("region", { name: /Alquiler vs\. ingresos/ })
      .getByText("Ver los datos del gráfico en una tabla");
    this.methodologyNote = page.getByText("Cómo leer estos datos y sus límites");
    this.trendMethodologyLink = this.main.getByRole("link", {
      name: "Ver la metodología completa",
    });
  }

  open(query = "") {
    return this.page.goto(`${this.path}${query}`);
  }

  option(label: string | RegExp): Locator {
    return this.page.getByRole("radio", { name: label });
  }

  trendChart(zone: string): Locator {
    return this.page.getByRole("img", {
      name: new RegExp(`índices base 100 en \\d{4} para ${zone}\\.`),
    });
  }

  panel(zone: string): Locator {
    return this.page
      .getByRole("article")
      .filter({ has: this.page.getByRole("heading", { name: zone }) });
  }

  async addZone(search: string, option: string | RegExp) {
    await this.zoneInput.fill(search);
    await this.page.getByRole("option", { name: option }).click();
  }
}
