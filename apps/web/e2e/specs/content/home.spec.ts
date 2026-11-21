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
    await expect(home.mapCta).toHaveAttribute("href", "/prices/map");
    await expect(home.evolutionCta).toHaveAttribute("href", "/prices/evolution");
  });

  test("shows statistics (or a fallback notice), tools and sources", async ({ page }) => {
    const home = new HomePage(page);
    await home.goto();
    await expect(home.stats).toBeVisible();
    await expect(home.stats.getByText(/€\/m²|no podemos cargar/).first()).toBeVisible();
    await expect(home.tools.getByRole("link")).toHaveCount(7);
    await expect(home.sources.getByText("MIVAU")).toBeVisible();
  });

  test("has no WCAG 2.2 AA violations", async ({ page, expectNoA11yViolations }) => {
    const home = new HomePage(page);
    await home.goto();
    await expect(home.stats).toBeVisible();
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
