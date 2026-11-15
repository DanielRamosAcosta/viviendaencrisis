import { expect, test } from "../../fixtures";
import { mockApi } from "../../fixtures/maps-api";
import { ExplorerPage } from "../../pages/explorer.page";

test.describe("/data/explorer", () => {
  test("finds a municipality with the keyboard and shows its card", async ({ page }) => {
    await mockApi(page);
    const explorer = new ExplorerPage(page);
    await explorer.open();
    await explorer.searchAndPick("geta", "Getafe");
    await expect(explorer.cardTitle("Getafe")).toBeVisible();
    await expect(explorer.card).toContainText("Madrid · Comunidad de Madrid");
    await expect(explorer.card).toContainText("196.337");
    await expect(explorer.card.getByRole("link", { name: /Ver en el mapa/ })).toHaveAttribute(
      "href",
      /parent=28&zone=28065/,
    );
    await expect(page).toHaveURL(/code=28065/);
  });

  test("opens a municipality from the URL", async ({ page, expectNoA11yViolations }) => {
    await mockApi(page);
    const explorer = new ExplorerPage(page);
    await explorer.open("?code=28065");
    await expect(explorer.cardTitle("Getafe")).toBeVisible();
    await expect(explorer.card.getByRole("img", { name: /Localización de Getafe/ })).toBeVisible();
    await expectNoA11yViolations();
  });

  test("near me uses geolocation and the locate endpoint", async ({ page, context }) => {
    await context.grantPermissions(["geolocation"]);
    await context.setGeolocation({ latitude: 40.305, longitude: -3.732 });
    await mockApi(page);
    const explorer = new ExplorerPage(page);
    await explorer.open();
    await explorer.nearMe.click();
    await expect(explorer.cardTitle("Getafe")).toBeVisible();
  });
});
