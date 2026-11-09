import { expect, test } from "@playwright/test";
import { LoginPage } from "../../pages/login.page";

// Browser → API calls are mocked at the network layer, so these run without a real API and in parallel.
test.describe("login (magic link)", () => {
  test("validates the email before calling the API", async ({ page }) => {
    const login = new LoginPage(page);
    const calls = await login.mockMagicLink();
    await login.goto();
    await login.submit.click();
    await expect(page.getByText("Escribe tu correo electrónico.")).toBeVisible();
    await expect(login.email).toHaveAttribute("aria-invalid", "true");
    expect(calls).toHaveLength(0);
  });

  test("requests a link with absolute callback URLs and shows the confirmation", async ({
    page,
    baseURL,
  }) => {
    const login = new LoginPage(page);
    const calls = await login.mockMagicLink();
    await login.goto("?next=%2Fadmin%2Fusers");
    await login.requestLink("ana@example.com");
    await expect(login.sentHeading).toBeFocused();
    await expect(login.resend).toBeDisabled();
    const origin = new URL(baseURL!).origin;
    expect(calls[0]).toMatchObject({
      email: "ana@example.com",
      callbackURL: `${origin}/admin/users`,
      errorCallbackURL: `${origin}/login?next=%2Fadmin%2Fusers`,
    });
  });

  test("ignores external ?next= targets (no open redirect)", async ({ page, baseURL }) => {
    const login = new LoginPage(page);
    const calls = await login.mockMagicLink();
    await login.goto("?next=https%3A%2F%2Fevil.example");
    await login.requestLink("ana@example.com");
    await expect(login.sentHeading).toBeVisible();
    expect(calls[0]).toMatchObject({ callbackURL: `${new URL(baseURL!).origin}/account` });
  });

  test("explains an expired link", async ({ page }) => {
    const login = new LoginPage(page);
    await login.goto("?error=EXPIRED_TOKEN");
    await expect(login.alert).toContainText("ha caducado");
  });

  test("shows an error when the API fails", async ({ page }) => {
    const login = new LoginPage(page);
    await login.mockMagicLink(500);
    await login.goto();
    await login.requestLink("ana@example.com");
    await expect(login.alert).toContainText("No hemos podido enviar el enlace");
  });
});
