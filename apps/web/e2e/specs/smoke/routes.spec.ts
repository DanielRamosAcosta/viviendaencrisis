import { test, expect } from "../../fixtures";
import { RoutePage } from "../../pages/route.page";

const PUBLIC_ROUTES = [
  "/",
  "/prices",
  "/prices/evolution",
  "/prices/compare",
  "/prices/map",
  "/prices/affordability",
  "/prices/ranking",
  "/data",
  "/data/explorer",
  "/data/download",
  "/data/methodology",
  "/about",
  "/about/project",
  "/about/faq",
  "/about/glossary",
  "/privacy",
  "/login",
];

for (const path of PUBLIC_ROUTES) {
  test(`${path} renders the layout and is accessible`, async ({ page, expectNoA11yViolations }) => {
    const route = new RoutePage(page, path);
    const response = await route.goto();

    expect(response?.status()).toBe(200);
    await expect(route.navigation).toBeVisible();
    await expect(route.main).toBeVisible();
    await expect(route.heading()).toBeVisible();
    await expect(page).toHaveTitle(/.+/);
    await expectNoA11yViolations();
  });
}

test("unknown routes return 404", async ({ page }) => {
  const response = await page.goto("/this-route-does-not-exist");
  expect(response?.status()).toBe(404);
  await expect(page).toHaveTitle("404 — Página no encontrada · Vivienda en Crisis");
});
