import { expect, test } from "../../fixtures";
import { ConsentBanner } from "../../pages/consent.page";
import { HomePage } from "../../pages/home.page";

test.describe("landing page", () => {
  test.beforeEach(async ({ page }) => ConsentBanner.preset(page));

  test("has a single h1 and the main calls to action", async ({ page }) => {
    const home = new HomePage(page);
    await home.goto();
    await expect(home.heading()).toHaveCount(1);
    await expect(home.heading()).toContainText("La vivienda es un derecho.");
    await expect(home.regionCta).toHaveAttribute("href", "#donde-vives");
    await expect(home.mapCta).toHaveAttribute("href", "/prices/map");
  });

  test("speaks to the public and points professionals to the tools", async ({ page }) => {
    const home = new HomePage(page);
    await home.goto();
    await expect(home.regionPoster).toBeVisible();
    await expect(home.posters).toBeVisible();
    await expect(home.pros.getByRole("link")).toHaveCount(2);
    await expect(home.pros.getByRole("link", { name: /Herramientas de precios/ })).toHaveAttribute(
      "href",
      "/prices",
    );
    await expect(home.pros.getByRole("link", { name: /Datos y descargas/ })).toHaveAttribute(
      "href",
      "/data",
    );
    await expect(home.sources.getByText("MIVAU")).toBeVisible();
  });

  test("has no WCAG 2.2 AA violations", async ({ page, expectNoA11yViolations }) => {
    const home = new HomePage(page);
    await home.goto();
    await expect(home.regionPoster).toBeVisible();
    await expectNoA11yViolations();
  });

  test("has social metadata", async ({ page }) => {
    await new HomePage(page).goto();
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
      "content",
      /opengraph-image/,
    );
    await expect(page.locator('meta[name="description"]')).toHaveAttribute(
      "content",
      /alquiler y compraventa/,
    );
  });
});
