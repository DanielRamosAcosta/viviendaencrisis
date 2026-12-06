import { expect, test } from "../../fixtures";
import { mockApi } from "../../fixtures/maps-api";
import { MapPage } from "../../pages/map.page";

test.describe("/prices/map tension layer (mocked API)", () => {
  test("shows the categorical layer with disclaimer, legend, panel and table", async ({
    page,
    expectNoA11yViolations,
  }) => {
    await mockApi(page);
    const map = new MapPage(page);
    await map.open();
    await map.metric.selectOption("tension");

    const disclaimer = page.getByText(/no es la declaración oficial/);
    await expect(disclaimer).toBeVisible();
    await expect(page.getByRole("link", { name: "Cómo se calcula" })).toHaveAttribute(
      "href",
      "/data/methodology",
    );
    await expect(page.getByText("Periodo: 2019–2024")).toBeVisible();

    const legend = page.getByRole("figure", { name: /Zonas tensionadas/ });
    await expect(legend.getByRole("listitem")).toHaveCount(5 + 3);
    await expect(legend).toContainText("Cumple los dos criterios (1 zona)");
    await expect(legend).toContainText("Criterio de precio (1 zona)");

    // Table sorted by severity: both criteria first
    await expect(map.rowHeaders().first()).toHaveText("Barcelona");
    await expect(page.getByRole("row").nth(1)).toContainText("Cumple los dos criterios");

    await map.selectZone("Madrid");
    await expect(map.panel).toContainText("Criterio de precio");
    await expect(map.panel).toContainText("+26,4 %");
    await expect(map.panel).toContainText("+7,7 p.p.");
    await expect(page).toHaveURL(/metric=tension/);
    await expectNoA11yViolations();
  });
});

test.describe("/prices/map municipal coverage", () => {
  test("switching to municipalities defaults to rent and explains missing data", async ({
    page,
  }) => {
    await mockApi(page);
    const map = new MapPage(page);
    await map.open();
    await expect(map.metric).toHaveValue("sale_eur_m2");
    await map.level("Municipios").check();
    await expect(map.metric).toHaveValue("rent_eur_m2");
    // the metric follows the level until the user picks one, so only the level goes in the URL
    await expect(page).toHaveURL(/level=municipality/);
    await expect(map.legend).toContainText("El SERPAVI solo cubre los municipios");
  });

  test("an explicit metric in the URL is kept at the municipality level", async ({ page }) => {
    await mockApi(page);
    const map = new MapPage(page);
    await map.open("?metric=sale_eur_m2&level=municipality&parent=28");
    await expect(map.metric).toHaveValue("sale_eur_m2");
    await expect(map.legend).toContainText("municipios de más de 25.000 habitantes");
  });
});

test.describe("/prices/map tension layer on mobile", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("the wide tension table scrolls inside its region without widening the page", async ({
    page,
  }) => {
    await mockApi(page);
    const map = new MapPage(page);
    await map.open("?metric=tension&level=province");
    await expect(map.rowHeaders().first()).toHaveText("Barcelona");
    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(scrollWidth).toBeLessThanOrEqual(390);
  });
});
