import { expect, test } from "@playwright/test";
import { AccountPage } from "../../pages/account.page";
import { AdminUsersPage } from "../../pages/admin-users.page";

test.describe("protected pages (anonymous)", () => {
  test("/account redirects to login with next", async ({ page }) => {
    await new AccountPage(page).goto();
    await expect(page).toHaveURL(/\/login\?next=%2Faccount$/);
  });

  test("/admin/users redirects to login keeping the query", async ({ page }) => {
    await new AdminUsersPage(page).goto("?q=ana");
    await expect(page).toHaveURL(/\/login\?next=%2Fadmin%2Fusers%3Fq%3Dana$/);
  });
});

/**
 * Signed-in flows need a session cookie the API accepts. Provide it as raw `name=value` pairs
 * (e.g. from a test-mode API) via E2E_ADMIN_COOKIE / E2E_USER_COOKIE; skipped otherwise.
 */
const cookiesFor = (raw: string, baseURL: string) =>
  raw.split(";").map((pair) => {
    const [name, ...v] = pair.trim().split("=");
    return { name, value: v.join("="), url: baseURL };
  });

test.describe("protected pages (signed in)", () => {
  test("a regular user gets a 403 view on /admin", async ({ page, context, baseURL }) => {
    test.skip(!process.env.E2E_USER_COOKIE, "E2E_USER_COOKIE not set");
    await context.addCookies(cookiesFor(process.env.E2E_USER_COOKIE!, baseURL!));
    await page.goto("/admin");
    await expect(page.getByText("Acceso restringido")).toBeVisible();
  });

  test("an admin can see the account page and the users table", async ({
    page,
    context,
    baseURL,
  }) => {
    test.skip(!process.env.E2E_ADMIN_COOKIE, "E2E_ADMIN_COOKIE not set");
    await context.addCookies(cookiesFor(process.env.E2E_ADMIN_COOKIE!, baseURL!));
    const account = new AccountPage(page);
    await account.goto();
    await expect(account.heading).toBeVisible();
    await expect(page.getByRole("link", { name: "Admin", exact: true })).toBeVisible();

    const admin = new AdminUsersPage(page);
    await admin.goto();
    await expect(admin.table).toBeVisible();
    await admin.search.fill("zzz-nobody");
    await admin.submitSearch.click();
    await expect(page.getByText("No hay usuarios que coincidan con la búsqueda.")).toBeVisible();
  });
});
