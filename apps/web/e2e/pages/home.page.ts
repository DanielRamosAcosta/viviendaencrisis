import type { Locator, Page } from "@playwright/test";
import { BasePage } from "./base.page";

/** Landing page (/). */
export class HomePage extends BasePage {
  readonly path = "/";
  readonly regionCta: Locator;
  readonly mapCta: Locator;
  readonly regionPoster: Locator;
  readonly regionSelect: Locator;
  readonly locateButton: Locator;
  readonly regionKicker: Locator;
  readonly regionStatements: Locator;
  readonly posters: Locator;
  readonly pros: Locator;
  readonly sources: Locator;

  constructor(page: Page) {
    super(page);
    const hero = page.getByRole("region", { name: /La vivienda es un derecho/ });
    this.regionCta = hero.getByRole("link", { name: "¿Dónde vives?" });
    this.mapCta = hero.getByRole("link", { name: "Ver el mapa" });
    this.regionPoster = page.getByRole("region", { name: "¿Dónde vives?" });
    this.regionSelect = this.regionPoster.getByLabel("Tu comunidad autónoma");
    this.locateButton = this.regionPoster.getByRole("button", { name: "Usar mi ubicación" });
    this.regionKicker = this.regionPoster.getByText(/Tu comunidad:|¿Aún no has elegido\?/);
    this.regionStatements = this.regionPoster.getByRole("listitem");
    this.posters = page.getByRole("region", { name: "No es una sensación. Son cifras." });
    this.pros = page.getByRole("region", { name: /Para periodistas e investigadores/ });
    this.sources = page.getByRole("complementary", { name: "Fuentes" });
  }

  async chooseRegion(name: string) {
    await this.regionSelect.selectOption({ label: name });
  }
}
