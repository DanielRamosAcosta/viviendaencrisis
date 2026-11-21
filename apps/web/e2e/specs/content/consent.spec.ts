import { expect, test } from "../../fixtures";
import { ConsentBanner } from "../../pages/consent.page";
import { HomePage } from "../../pages/home.page";
import { RoutePage } from "../../pages/route.page";

const UMAMI = 'script[src="https://cloud.umami.is/script.js"]';

test.describe("consent banner", () => {
  test("is shown on first visit without blocking the page", async ({
    page,
    expectNoA11yViolations,
  }) => {
    const home = new HomePage(page);
    await home.goto();
    const banner = new ConsentBanner(page);
    await expect(banner.region).toBeVisible();
    await expect(banner.accept).toBeVisible();
    await expect(banner.reject).toBeVisible();
    // Non-blocking: the rest of the page stays interactive.
    await home.mapCta.focus();
    await expect(home.mapCta).toBeFocused();
    await expectNoA11yViolations();
  });

  test("rejecting hides it, keeps analytics off and is remembered", async ({ page }) => {
    await new HomePage(page).goto();
    const banner = new ConsentBanner(page);
    await banner.reject.click();
    await expect(banner.region).toBeHidden();
    await page.reload();
    await expect(banner.region).toBeHidden();
    await expect(page.locator(UMAMI)).toHaveCount(0);
  });

  test("can be reopened from the footer", async ({ page }) => {
    await ConsentBanner.preset(page, "denied");
    await new RoutePage(page, "/about").goto();
    const banner = new ConsentBanner(page);
    await expect(banner.region).toBeHidden();
    await banner.footerPreferences.click();
    await expect(banner.region).toBeVisible();
    await expect(banner.region).toBeFocused();
  });
});
