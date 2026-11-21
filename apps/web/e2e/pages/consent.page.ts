import type { Locator, Page } from "@playwright/test";

/** Cookie/analytics consent banner, present on every page until a choice is made. */
export class ConsentBanner {
  readonly region: Locator;
  readonly accept: Locator;
  readonly reject: Locator;
  readonly footerPreferences: Locator;

  constructor(readonly page: Page) {
    this.region = page.getByRole("region", { name: "¿Nos dejas medir las visitas?" });
    this.accept = this.region.getByRole("button", { name: "Aceptar" });
    this.reject = this.region.getByRole("button", { name: "Rechazar" });
    this.footerPreferences = page
      .getByRole("contentinfo")
      .getByRole("button", { name: "Preferencias de cookies" });
  }

  /** Store a choice before the page loads, so tests not about consent are not covered by the banner. */
  static async preset(page: Page, choice: "granted" | "denied" = "denied") {
    await page.addInitScript((c) => {
      localStorage.setItem("vec-consent", JSON.stringify({ choice: c, at: Date.now() }));
    }, choice);
  }
}
