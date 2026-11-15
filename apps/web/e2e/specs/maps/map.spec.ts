import { expect, test } from "../../fixtures";
import { mockApi } from "../../fixtures/maps-api";
import { MapPage } from "../../pages/map.page";

test.describe("/prices/map", () => {
  test("renders the choropleth, legend and the accessible zone table", async ({
    page,
    expectNoA11yViolations,
  }) => {
    await mockApi(page);
    const map = new MapPage(page);
    await map.open();
    await expect(map.map).toBeVisible();
    await expect(map.metric).toHaveValue("sale_eur_m2");
    await expect(map.level("Provincias")).toBeChecked();
    await expect(map.legend.getByRole("listitem")).toHaveCount(5);
    // Sorted by value (high to low) by default
    await expect(map.rowHeaders().first()).toHaveText("Illes Balears");
    await expect(page.getByText("Último dato: 2026-Q2")).toBeVisible();
    await map.selectZone("Madrid");
    await expectNoA11yViolations();
  });

  test("selecting a zone in the table opens the side panel with links", async ({ page }) => {
    await mockApi(page);
    const map = new MapPage(page);
    await map.open();
    await map.selectZone("Barcelona");
    await expect(map.panel.getByRole("link", { name: /Ver evolución temporal/ })).toHaveAttribute(
      "href",
      "/prices/evolution?geo=08&indicator=sale&unit=eur_m2",
    );
    await expect(map.panel.getByRole("img", { name: /Evolución de/ })).toBeVisible();
    await expect(page).toHaveURL(/zone=08/);
  });

  test("table search filters zones", async ({ page }) => {
    await mockApi(page);
    const map = new MapPage(page);
    await map.open();
    await map.tableSearch.fill("avila");
    await expect(map.rowHeaders()).toHaveText(["Ávila"]);
  });

  test("drills down from a province into its municipalities and back", async ({ page }) => {
    await mockApi(page);
    const map = new MapPage(page);
    await map.open();
    await map.selectZone("Madrid");
    await map.panel.getByRole("button", { name: "Ver municipios de la provincia" }).click();
    await expect(map.scope.getByText("Madrid")).toBeVisible();
    await expect(map.level("Municipios")).toBeChecked();
    // Zones with data first (by value), then the province's municipalities without data
    await expect(map.rowHeaders().nth(0)).toHaveText("Madrid");
    await expect(map.rowHeaders().nth(1)).toHaveText("Alcobendas");
    await expect(map.rowHeaders().nth(2)).toHaveText("Getafe");
    await expect(page).toHaveURL(/parent=28/);
    await map.scope.getByRole("button", { name: "España" }).click();
    await expect(map.level("Provincias")).toBeChecked();
  });

  test("HPI is only available by region", async ({ page }) => {
    await mockApi(page);
    const map = new MapPage(page);
    await map.open();
    await map.metric.selectOption("hpi_index");
    await expect(map.level("Comunidades")).toBeChecked();
    await expect(map.level("Provincias")).toBeDisabled();
  });

  test("shows an error with retry when the data cannot be loaded", async ({ page }) => {
    await mockApi(page, { failSnapshot: true });
    const map = new MapPage(page);
    await map.open();
    await expect(
      page.getByRole("alert").filter({ hasText: "No se han podido cargar los datos del mapa" }),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: "Reintentar" })).toBeVisible();
  });
});
