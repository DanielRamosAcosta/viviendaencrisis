import { expect, test } from "../../fixtures";
import { ConsentBanner } from "../../pages/consent.page";
import { ContentPage, DownloadPage } from "../../pages/content.page";

const PAGES = [
  { path: "/prices", title: "Precios" },
  { path: "/data", title: "Datos abiertos" },
  { path: "/data/methodology", title: "Fuentes y metodología" },
  { path: "/data/download", title: "Descargar datos" },
  { path: "/about", title: "Información" },
  { path: "/about/project", title: "Qué es Vivienda en Crisis" },
  { path: "/about/faq", title: "Preguntas frecuentes" },
  { path: "/about/glossary", title: "Glosario" },
  { path: "/privacy", title: "Privacidad" },
];

test.describe("content pages", () => {
  test.beforeEach(async ({ page }) => ConsentBanner.preset(page));

  for (const { path, title } of PAGES) {
    test(`${path} has one h1, breadcrumbs, a title and no a11y violations`, async ({
      page,
      expectNoA11yViolations,
    }) => {
      const content = new ContentPage(page, path);
      await content.goto();
      await expect(content.heading()).toHaveCount(1);
      await expect(content.heading()).toHaveText(title);
      await expect(content.breadcrumbs.getByRole("link", { name: "Inicio" })).toBeVisible();
      await expect(page).toHaveTitle(new RegExp(title));
      await expectNoA11yViolations();
    });
  }

  for (const { path, cards, first } of [
    { path: "/prices", cards: 5, first: "Mapa" },
    { path: "/data", cards: 3, first: "Explorador" },
    { path: "/about", cards: 4, first: "Qué es" },
  ]) {
    test(`${path} hub shows one card per tool with a key number`, async ({ page }) => {
      const hub = new ContentPage(page, path);
      await hub.goto();
      // Card links: every list link in <main> except the breadcrumb trail.
      const links = hub.main
        .getByRole("listitem")
        .getByRole("link")
        .filter({ hasNot: hub.breadcrumbs.getByRole("link") })
        .filter({ hasNotText: /^Inicio$/ });
      await expect(links).toHaveCount(cards);
      await expect(links.first()).toContainText(first);
      await expect(links.first()).toContainText(/\d|CSV|TFM/);
    });
  }

  test("prices hub keeps the long explanations behind disclosures", async ({ page }) => {
    await new ContentPage(page, "/prices").goto();
    const answer = page.getByText(/valor tasado de la vivienda libre/);
    await expect(answer).toBeHidden();
    await page.getByText("¿Compraventa o alquiler?").click();
    await expect(answer).toBeVisible();
  });

  test("methodology documents the affordability formulas", async ({ page }) => {
    await new ContentPage(page, "/data/methodology").goto();
    await expect(page.getByText(/alquiler mensual \(€\) × 12 ÷ renta neta media/)).toBeVisible();
    await expect(page.getByText(/precio \(€\/m²\) × 80 m² ÷ renta neta media/)).toBeVisible();
    await expect(page.getByRole("table", { name: "Conjuntos de datos integrados" })).toBeVisible();
  });

  test("FAQ answers expand on demand", async ({ page }) => {
    await new ContentPage(page, "/about/faq").goto();
    const answer = page.getByText(/De fuentes oficiales/);
    await expect(answer).toBeHidden();
    await page.getByText("¿De dónde salen los datos?").click();
    await expect(answer).toBeVisible();
  });

  test("privacy notice covers cookies, rights and contact", async ({ page }) => {
    await new ContentPage(page, "/privacy").goto();
    await expect(page.getByRole("heading", { name: "Cookies" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Tus derechos" })).toBeVisible();
    await expect(
      page.getByRole("link", { name: "privacidad@viviendaencrisis.com" }),
    ).toHaveAttribute("href", "mailto:privacidad@viviendaencrisis.com");
    await expect(
      page.getByRole("link", { name: /Agencia Española de Protección de Datos/ }),
    ).toBeVisible();
  });
});

test.describe("data download builder", () => {
  test.beforeEach(async ({ page }) => ConsentBanner.preset(page));

  // Uses the national level so it does not depend on which zones are loaded in the database.
  test("builds a CSV export link for the chosen indicator and level", async ({ page }) => {
    const download = new DownloadPage(page);
    await download.goto();
    await expect(download.form).toBeVisible();
    await download.indicator.selectOption("hpi:index");
    await download.level.selectOption("country");
    await expect(download.downloadLink).toHaveAttribute(
      "href",
      /\/api\/prices\/export\.csv\?geo=ES&indicator=hpi&unit=index/,
    );
    await download.from.fill("2015");
    await expect(download.directUrl).toHaveValue(/&from=2015/);
  });
});

test("robots.txt and sitemap.xml are served", async ({ request }) => {
  const robots = await request.get("/robots.txt");
  expect(await robots.text()).toContain("Sitemap:");
  const sitemap = await request.get("/sitemap.xml");
  expect(await sitemap.text()).toContain("/data/methodology");
});
