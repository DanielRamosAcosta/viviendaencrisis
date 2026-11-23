import { expect, test } from "../../fixtures";
import { ConsentBanner } from "../../pages/consent.page";
import { HomePage } from "../../pages/home.page";

const CATALONIA = {
  code: "CA09",
  level: "region",
  name: "Cataluña",
  parentCode: "ES",
  properties: {},
};

test.describe("landing: ¿Dónde vives?", () => {
  test.beforeEach(async ({ page }) => ConsentBanner.preset(page));

  test("shows a default region, then the chosen one, and remembers it", async ({ page }) => {
    const home = new HomePage(page);
    await home.goto();
    await expect(home.regionStatements).toHaveCount(4);
    await expect(home.regionSelect).toHaveValue("");

    await home.chooseRegion("Comunidad de Madrid");
    await expect(home.regionKicker).toContainText("Tu comunidad: Comunidad de Madrid");
    await expect(home.regionStatements).toHaveCount(4);

    await page.reload();
    await expect(home.regionSelect).toHaveValue("CA13");
    await expect(home.regionKicker).toContainText("Tu comunidad: Comunidad de Madrid");
  });

  test("keeps the grid size when switching regions (no layout shift)", async ({ page }) => {
    const home = new HomePage(page);
    await home.goto();
    const list = home.regionPoster.getByRole("list");
    const before = await list.boundingBox();
    await home.chooseRegion("Melilla");
    await expect(home.regionKicker).toContainText("Melilla");
    const after = await list.boundingBox();
    expect(after?.y).toBe(before?.y);
  });

  test("locates the region only after a click", async ({ page, context }) => {
    let located = 0;
    await page.route(/\/api\/geo\/locate/, (route) => {
      located += 1;
      expect(new URL(route.request().url()).searchParams.get("level")).toBe("region");
      return route.fulfill({ contentType: "application/json", body: JSON.stringify(CATALONIA) });
    });
    await context.grantPermissions(["geolocation"]);
    await context.setGeolocation({ latitude: 41.3874, longitude: 2.1686 });

    const home = new HomePage(page);
    await home.goto();
    await expect(home.locateButton).toBeVisible();
    expect(located).toBe(0);

    await home.locateButton.click();
    await expect(home.regionSelect).toHaveValue("CA09");
    await expect(home.regionKicker).toContainText("Tu comunidad: Cataluña");
    expect(located).toBe(1);
  });

  test("explains a denied location and keeps the list usable", async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "geolocation", {
        value: {
          getCurrentPosition: (_ok: unknown, fail: (e: { code: number }) => void) =>
            fail({ code: 1 }),
        },
      });
    });
    const home = new HomePage(page);
    await home.goto();
    await home.locateButton.click();
    await expect(home.regionPoster.getByRole("status")).toContainText("No hay permiso");
    await home.chooseRegion("Galicia");
    await expect(home.regionKicker).toContainText("Galicia");
  });

  test("has no WCAG 2.2 AA violations after choosing", async ({ page, expectNoA11yViolations }) => {
    const home = new HomePage(page);
    await home.goto();
    await home.chooseRegion("Canarias");
    await expect(home.regionKicker).toContainText("Canarias");
    await expectNoA11yViolations();
  });
});
