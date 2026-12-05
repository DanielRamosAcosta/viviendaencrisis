import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import { IBM_Plex_Mono, Newsreader, Oswald, Russo_One } from "next/font/google";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { ConsentBanner } from "@/components/consent/ConsentBanner";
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

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("common");
  return {
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://viviendaencrisis.com"),
    title: { default: "Vivienda en Crisis", template: "%s · Vivienda en Crisis" },
    description: t("siteDescription"),
    openGraph: { type: "website", locale: "es_ES", siteName: "Vivienda en Crisis" },
    twitter: { card: "summary_large_image" },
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
            {children}
          </main>
          <Footer />
          <div className="press-wedge" aria-hidden="true" />
          <ConsentBanner websiteId={process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID} />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
