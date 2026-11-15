import { expect, test } from "../../fixtures";
import { ExplorerPage } from "../../pages/explorer.page";
import { MapPage } from "../../pages/map.page";

// Against the real API and the seeded dataset (no mocks): CI seeds MongoDB with the committed open data.
test.describe("maps with real data", () => {
  test("province map joins every geometry with a snapshot value", async ({ page }) => {
    const map = new MapPage(page);
    await map.open();
    await expect(map.legend.getByRole("listitem")).toHaveCount(5);
    await expect(page.getByText(/^Último dato: \d{4}-Q[1-4]$/)).toBeVisible();
    await expect(page.getByText("Mostrando 50 de 52 zonas")).toBeVisible();
    // Sorted by value: the most expensive province has a figure, not "Sin datos"
    await expect(page.getByRole("row").nth(1).getByRole("cell").first()).toHaveText(
      /^\d{1,3}(\.\d{3})*$/,
    );
  });

  test("drills into Madrid municipalities with rent data", async ({ page }) => {
    const map = new MapPage(page);
    await map.open("?metric=rent_eur_month&level=municipality&parent=28&zone=28079");
    await expect(map.panel.getByRole("heading", { level: 2, name: "Madrid" })).toBeVisible();
    await expect(map.panel.getByRole("img", { name: /Evolución de/ })).toBeVisible();
    await expect(map.legend.getByRole("listitem")).toHaveCount(5);
  });

  test("explorer finds Getafe and shows its population", async ({ page }) => {
    const explorer = new ExplorerPage(page);
    await explorer.open();
    await explorer.searchAndPick("getafe", "Getafe");
    await expect(explorer.cardTitle("Getafe")).toBeVisible();
    await expect(explorer.card).toContainText("Comunidad de Madrid");
    await expect(explorer.card).toContainText(/Población\s*\d{3}\.\d{3}/);
  });
});
