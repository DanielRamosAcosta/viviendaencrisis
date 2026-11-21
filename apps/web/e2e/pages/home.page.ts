import type { Locator, Page } from "@playwright/test";
import { BasePage } from "./base.page";

/** Landing page (/). */
export class HomePage extends BasePage {
  readonly path = "/";
  readonly mapCta: Locator;
  readonly evolutionCta: Locator;
  readonly stats: Locator;
  readonly tools: Locator;
  readonly sources: Locator;

  constructor(page: Page) {
    super(page);
    const hero = page.getByRole("region", { name: /La vivienda es un derecho/ });
    this.mapCta = hero.getByRole("link", { name: "Ver el mapa de precios" });
    this.evolutionCta = hero.getByRole("link", { name: "Evolución desde 1995" });
    this.stats = page.getByRole("region", { name: "La crisis, en cifras" });
    this.tools = page.getByRole("region", { name: "Herramientas para entender el mercado" });
    this.sources = page.getByRole("region", { name: "Datos oficiales, abiertos y verificables" });
  }
}
