import { expect, test } from "../../fixtures";
import { AffordabilityPage } from "../../pages/affordability.page";
import { ComparePage } from "../../pages/compare.page";
import { EvolutionPage } from "../../pages/evolution.page";
import { RankingPage } from "../../pages/ranking.page";

// Read-only pages backed by the public API (CI seeds the committed open data with `pnpm -r run seed`):
// every test is independent and parallel-safe.

test.describe("price chart pages are accessible", () => {
  for (const Page of [EvolutionPage, ComparePage, AffordabilityPage, RankingPage]) {
    test(`${Page.name} has no WCAG 2.2 AA violations`, async ({ page, expectNoA11yViolations }) => {
      const screen = new Page(page);
      await screen.goto();
      await expect(screen.heading()).toBeVisible();
      await expect(screen.main.getByRole("form").first()).toBeVisible();
      await expectNoA11yViolations();
    });
  }
});

test.describe("price evolution", () => {
  test("renders the default selection with a trend summary and a data table", async ({ page }) => {
    const evolution = new EvolutionPage(page);
    await evolution.goto();
    await expect(evolution.heading()).toHaveText(/Evolución temporal/i);
    await expect(evolution.selectedZones).toHaveCount(3);
    await expect(evolution.chart).toHaveAttribute("aria-label", /España: de .* a .*/);
    await evolution.dataDetails.click();
    await expect(evolution.main.getByRole("table").first()).toBeVisible();
  });

  test("keeps the selection in the URL when adding and removing zones", async ({ page }) => {
    const evolution = new EvolutionPage(page);
    await evolution.open("?zone=ES");
    await evolution.addZone("andal", /^Andalucía/);
    await expect(page).toHaveURL(/zone=ES&zone=CA01/);
    await expect(evolution.chart).toHaveAttribute("aria-label", /Andalucía/);
    await evolution.removeZone("Andalucía").click();
    await expect(page).not.toHaveURL(/CA01/);
  });

  test("switches indicator and supports back navigation", async ({ page }) => {
    const evolution = new EvolutionPage(page);
    await evolution.open("?zone=CA13&zone=CA09");
    await evolution.measure(/Alquiler \(€\/mes\)/).check();
    await expect(page).toHaveURL(/measure=rent_eur_month/);
    await page.goBack();
    await expect(page).not.toHaveURL(/measure=rent_eur_month/);
    await expect(evolution.measure(/Compraventa/)).toBeChecked();
  });

  test("shows a notice for zones without data", async ({ page }) => {
    const evolution = new EvolutionPage(page);
    await evolution.open("?zone=ES&zone=CA13&measure=rent_eur_m2");
    await expect(page.getByText(/No hay datos de .* para: España/)).toBeVisible();
  });
});

test.describe("compare zones", () => {
  test("shows a base-100 chart and the YoY table", async ({ page }) => {
    const compare = new ComparePage(page);
    await compare.open("?zone=CA13&zone=CA09&base=2015");
    await expect(compare.relativeChart).toBeVisible();
    await expect(compare.baseYear).toHaveValue("2015");
    await expect(compare.yoyTable.getByRole("row")).toHaveCount(3);
  });
});

test.describe("affordability", () => {
  test("summarises the rent-burden threshold and links to the methodology", async ({ page }) => {
    const affordability = new AffordabilityPage(page);
    await affordability.goto();
    await expect(affordability.chart).toHaveAttribute("aria-label", /superan el 30 %/);
    await affordability.option("Provincias").check();
    await expect(page).toHaveURL(/level=province/);
    await expect(affordability.methodologyLink).toHaveAttribute("href", "/data/methodology");
  });

  test("compares rent and income growth for the default regions", async ({ page }) => {
    const affordability = new AffordabilityPage(page);
    await affordability.goto();
    await expect(affordability.main.getByText("Por qué no aparece España")).toBeVisible();
    await expect(affordability.selectedZones).toHaveCount(3);
    await expect(affordability.trendCharts).toHaveCount(3);
    await expect(affordability.trendChart("Comunidad de Madrid")).toHaveAttribute(
      "aria-label",
      /Desde \d{4}, (el alquiler|los ingresos medios|alquiler e ingresos) ha/,
    );
    await expect(affordability.panel("Cataluña")).toContainText(/puntos más que|mismo ritmo/);
    await expect(affordability.effortChart).toHaveAttribute(
      "aria-label",
      /Comunitat Valenciana: del .* %/,
    );
    await affordability.trendDataDetails.click();
    await expect(
      affordability.main.getByRole("table", { name: /Índices de alquiler e ingresos/ }),
    ).toBeVisible();
  });

  test("keeps the trend selection in the URL across both forms", async ({ page }) => {
    const affordability = new AffordabilityPage(page);
    await affordability.open("?zone=CA13");
    await expect(affordability.trendCharts).toHaveCount(1);
    await affordability.addZone("galic", /^Galicia/);
    await expect(page).toHaveURL(/zone=CA13&zone=CA\d\d/);
    await expect(affordability.trendCharts).toHaveCount(2);
    await affordability.option("Con compraventa").check();
    await expect(page).toHaveURL(/indices=all/);
    // the ranking form carries the trend params along
    await affordability.option("Provincias").check();
    await expect(page).toHaveURL(/level=province/);
    await expect(page).toHaveURL(/zone=CA13&zone=CA\d\d/);
    await expect(page).toHaveURL(/indices=all/);
  });

  test("explains that Spain has no national rent and links the methodology", async ({ page }) => {
    const affordability = new AffordabilityPage(page);
    await affordability.open("?zone=ES&zone=CA13");
    await expect(affordability.main.getByText("Zonas sin alquiler publicado")).toBeVisible();
    await expect(affordability.trendCharts).toHaveCount(1);
    await affordability.methodologyNote.click();
    await expect(affordability.trendMethodologyLink).toHaveAttribute("href", "/data/methodology");
  });
});

test.describe("ranking", () => {
  test("sorts the table by name and exposes aria-sort", async ({ page }) => {
    const ranking = new RankingPage(page);
    await ranking.open("?level=region&measure=sale_eur_m2");
    await expect(ranking.columnHeader(/Compraventa/)).toHaveAttribute("aria-sort", "descending");
    await ranking.sortBy(/^Zona/).click();
    await expect(page).toHaveURL(/sort=name&dir=asc/);
    await expect(ranking.columnHeader(/^Zona/)).toHaveAttribute("aria-sort", "ascending");
    await expect(ranking.rows.nth(1)).toContainText("Andalucía");
  });
});
