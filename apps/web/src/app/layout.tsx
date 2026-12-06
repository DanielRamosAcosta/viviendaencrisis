import type { Metadata, Viewport } from "next";
import { NextIntlClientProvider } from "next-intl";
import { NuqsAdapter } from "nuqs/adapters/next/app";
import { getLocale, getTranslations } from "next-intl/server";
import { IBM_Plex_Mono, Newsreader, Oswald, Russo_One } from "next/font/google";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { ConsentBanner } from "@/components/consent/ConsentBanner";
import { ogLocale, SITE_NAME } from "@/lib/seo";
import { siteUrl } from "@/lib/site";
import "./globals.css";
import "./page-transition.css";

// Display face (poster voice). KONSTRUKT was requested but its OFL license could not be verified at the original source.
const russo = Russo_One({
  subsets: ["latin", "latin-ext"],
  variable: "--font-russo",
  weight: "400",
  display: "swap",
});
// Condensed UI voice: nav, buttons, labels, small headings. Variable font: one file for every weight.
const oswald = Oswald({
  subsets: ["latin", "latin-ext"],
  variable: "--font-oswald",
  display: "swap",
});
// Teletype voice for short text: captions, data labels, metadata, footer, table cells, hints.
const plexMono = IBM_Plex_Mono({
  subsets: ["latin", "latin-ext"],
  variable: "--font-plex-mono",
  weight: ["300", "400", "600"],
  display: "swap",
});
// Newspaper serif for long-form reading (methodology, privacy, FAQ, about). Variable with optical sizes.
const newsreader = Newsreader({
  subsets: ["latin", "latin-ext"],
  variable: "--font-newsreader",
  style: ["normal", "italic"],
  axes: ["opsz"],
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#1a1a1a",
  colorScheme: "light",
};

export async function generateMetadata(): Promise<Metadata> {
  const [t, locale] = await Promise.all([getTranslations("common"), getLocale()]);
  return {
    metadataBase: new URL(siteUrl()),
    applicationName: SITE_NAME,
    title: { default: SITE_NAME, template: `%s · ${SITE_NAME}` },
    description: t("siteDescription"),
    keywords: [
      "vivienda",
      "crisis de la vivienda",
      "precio del alquiler",
      "precio de la vivienda",
      "precio por metro cuadrado",
      "compraventa de vivienda",
      "asequibilidad",
      "esfuerzo de alquiler",
      "zonas tensionadas",
      "Ley de Vivienda",
      "SERPAVI",
      "INE",
      "MIVAU",
      "datos abiertos",
      "observatorio de vivienda",
      "mapa de precios",
      "España",
    ],
    authors: [{ name: "Daniel Ramos", url: "https://github.com/DanielRamosAcosta" }],
    creator: "Daniel Ramos",
    publisher: SITE_NAME,
    category: "housing",
    formatDetection: { telephone: false, email: false, address: false },
    robots: {
      index: true,
      follow: true,
      googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
    },
    openGraph: {
      type: "website",
      locale: ogLocale(locale),
      siteName: SITE_NAME,
      title: SITE_NAME,
      description: t("siteDescription"),
    },
    twitter: { card: "summary_large_image", title: SITE_NAME, description: t("siteDescription") },
  };
}

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const locale = await getLocale();
  const t = await getTranslations("common");
  return (
    <html
      lang={locale}
      className={`${russo.variable} ${oswald.variable} ${plexMono.variable} ${newsreader.variable}`}
    >
      <body>
        <NextIntlClientProvider>
          <a href="#main" className="skip-link">
            {t("skipToContent")}
          </a>
          <Navbar />
          <main id="main" tabIndex={-1}>
            {/* URL-backed view state (lib/search-params.ts) for client components */}
            <NuqsAdapter>{children}</NuqsAdapter>
          </main>
          <Footer />
          <div className="press-wedge" aria-hidden="true" />
          <ConsentBanner websiteId={process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID} />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
