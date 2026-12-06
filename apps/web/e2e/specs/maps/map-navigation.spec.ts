import { expect, test } from "../../fixtures";
import { mockApi } from "../../fixtures/maps-api";
import { MapPage } from "../../pages/map.page";

// Regression (Sentry VIVIENDAENCRISIS-WEB-1/2, VC-0085): with cacheComponents, Next keeps visited routes in
// <Activity>, and coming back reconnects the map's effects without remounting it. react-leaflet then added
// layers to a destroyed map ("reading 'appendChild'") and the page fell into the error screen.
test.describe("/prices/map client navigation", () => {
  test("the map survives leaving and coming back (back, forward, nav link)", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await mockApi(page);
    const map = new MapPage(page);

    await page.goto("/prices");
    await map.main.getByRole("link", { name: /Mapa El precio por m²/ }).click();
    await expect(map.heading("Mapa de precios")).toBeVisible();
    await expect(map.map).toBeVisible();

    await map.navLink(/^Precios$/i).click();
    await expect(page).toHaveURL(/\/prices$/);

    await page.goBack();
    await expect(map.heading("Mapa de precios")).toBeVisible();
    await page.goForward();
    await expect(page).toHaveURL(/\/prices$/);
    await page.goBack();
    await expect(map.heading("Mapa de precios")).toBeVisible();

    // Still interactive on the revived map: selecting a zone works and no error screen appeared.
    await map.selectZone("Madrid");
    await expect(page.getByText(/couldn.t load|no se ha podido cargar/i)).toHaveCount(0);
    expect(errors).toEqual([]);
  });
});
