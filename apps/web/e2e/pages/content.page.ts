import type { Locator, Page } from "@playwright/test";
import { BasePage } from "./base.page";

/** Static content page (hubs, about, methodology, privacy) with breadcrumbs. */
export class ContentPage extends BasePage {
  readonly breadcrumbs: Locator;

  constructor(
    page: Page,
    readonly path: string,
  ) {
    super(page);
    this.breadcrumbs = page.getByRole("navigation", { name: "Ruta de navegación" });
  }
}

/** /data/download export builder. */
export class DownloadPage extends ContentPage {
  readonly form: Locator;
  readonly indicator: Locator;
  readonly level: Locator;
  readonly from: Locator;
  readonly downloadLink: Locator;
  readonly directUrl: Locator;

  constructor(page: Page) {
    super(page, "/data/download");
    this.form = page.getByRole("form", { name: "Construye tu descarga" });
    this.indicator = page.getByLabel("Indicador");
    this.level = page.getByLabel("Nivel territorial");
    this.from = page.getByLabel("Desde (año)");
    this.downloadLink = page.getByRole("link", { name: "Descargar CSV" });
    this.directUrl = page.getByLabel("Enlace directo a esta descarga");
  }
}
