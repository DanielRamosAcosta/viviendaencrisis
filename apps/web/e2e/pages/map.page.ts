import { expect, type Locator, type Page } from "@playwright/test";
import { BasePage } from "./base.page";

/** Page object for /prices/map. */
export class MapPage extends BasePage {
  readonly path = "/prices/map";
  readonly metric: Locator;
  readonly map: Locator;
  readonly legend: Locator;
  readonly panel: Locator;
  readonly tableSearch: Locator;
  readonly scope: Locator;

  constructor(page: Page) {
    super(page);
    this.metric = page.getByRole("combobox", { name: "Indicador" });
    this.map = page.getByRole("region", { name: /Mapa coroplético/ });
    this.legend = page.getByRole("figure", { name: /€\/m²|€\/mes|índice/ });
    this.panel = page.getByRole("complementary", { name: "Zona seleccionada y leyenda" });
    this.tableSearch = page.getByRole("searchbox", { name: "Buscar zona" });
    this.scope = page.getByRole("navigation", { name: "Ámbito del mapa" });
  }

  async open(query = "") {
    await this.page.goto(`${this.path}${query}`);
    await expect(this.heading("Mapa de precios")).toBeVisible();
  }

  level(name: "Comunidades" | "Provincias" | "Municipios") {
    return this.page.getByRole("radio", { name });
  }

  zoneButton(name: string) {
    return this.page.getByRole("button", { name, exact: true });
  }

  rowHeaders() {
    return this.page.getByRole("rowheader");
  }

  async selectZone(name: string) {
    await this.zoneButton(name).click();
    await expect(this.panel.getByRole("heading", { level: 2, name })).toBeVisible();
  }
}
