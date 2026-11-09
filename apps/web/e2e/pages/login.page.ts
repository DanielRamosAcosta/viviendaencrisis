import type { Locator, Page } from "@playwright/test";

/** Page object for /login (magic-link sign in). */
export class LoginPage {
  readonly email: Locator;
  readonly submit: Locator;
  readonly sentHeading: Locator;
  readonly resend: Locator;
  readonly alert: Locator;

  constructor(readonly page: Page) {
    this.email = page.getByLabel("Correo electrónico");
    this.submit = page.getByRole("button", { name: "Enviar enlace de acceso" });
    this.sentHeading = page.getByRole("heading", { name: "Revisa tu correo" });
    this.resend = page.getByRole("button", { name: /Reenviar/ });
    // Excludes Next.js route announcer, which also has role="alert".
    this.alert = page.locator('[role="alert"]:not(#__next-route-announcer__)');
  }

  async goto(query = "") {
    await this.page.goto(`/login${query}`);
  }

  /** Intercepts the Better Auth magic-link request (browser → API) and returns the captured body. */
  async mockMagicLink(status = 200) {
    const calls: unknown[] = [];
    await this.page.route("**/api/auth/sign-in/magic-link", async (route) => {
      calls.push(route.request().postDataJSON());
      await route.fulfill({
        status,
        contentType: "application/json",
        body: JSON.stringify(status === 200 ? { status: true } : { message: "error" }),
      });
    });
    return calls;
  }

  async requestLink(email: string) {
    await this.email.fill(email);
    await this.submit.click();
  }
}
