import { expect, test } from "../../fixtures";
import { mockApi } from "../../fixtures/maps-api";
import { MapPage } from "../../pages/map.page";

// Regression: Leaflet panes (z-index 400+) used to paint over the fixed consent banner (z-index 50)
// and hide its buttons at the municipality level.
const VIEWPORTS = [
  { name: "desktop", width: 1440, height: 900 },
  { name: "mobile", width: 390, height: 844 },
];

for (const viewport of VIEWPORTS) {
  test.describe(`consent banner over the map (${viewport.name})`, () => {
    test.use({ viewport: { width: viewport.width, height: viewport.height } });

    test("banner buttons stay clickable at the municipality level", async ({ page }) => {
      await mockApi(page);
      const map = new MapPage(page);
      await map.open("?metric=sale_eur_m2&level=municipality&parent=38");
      await expect(map.map).toBeVisible();
      const banner = page.getByRole("region", { name: /Nos dejas medir/i });
      await expect(banner).toBeVisible();
      // Nothing from the map may paint over any part of the banner (sampled on a grid)
      const covered = await banner.evaluate((el) => {
        const r = el.getBoundingClientRect();
        const hits: string[] = [];
        for (let x = r.left + 4; x < r.right; x += 40) {
          for (let y = r.top + 4; y < r.bottom; y += 20) {
            const top = document.elementFromPoint(x, y);
            if (top && !el.contains(top)) hits.push(top.tagName + "." + top.className);
          }
        }
        return hits;
      });
      expect(covered).toEqual([]);
      for (const name of ["Rechazar", "Aceptar"]) {
        // `trial` runs the actionability checks, including that nothing else receives the click
        await banner.getByRole("button", { name }).click({ trial: true, timeout: 3000 });
      }
      await banner.getByRole("button", { name: "Rechazar" }).click();
      await expect(banner).toBeHidden();
    });
  });
}
