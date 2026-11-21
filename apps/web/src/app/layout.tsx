import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import { Inter, JetBrains_Mono, Montserrat, Oswald, Russo_One } from "next/font/google";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { ConsentBanner } from "@/components/consent/ConsentBanner";
import "./globals.css";

// Display face (poster voice). KONSTRUKT was requested but its OFL license could not be verified at the original source.
const russo = Russo_One({ subsets: ["latin"], variable: "--font-russo", weight: "400" });
const oswald = Oswald({ subsets: ["latin"], variable: "--font-oswald", weight: ["500", "700"] });
const montserrat = Montserrat({
  subsets: ["latin"],
  variable: "--font-montserrat",
  weight: ["600", "700"],
});
const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const jetbrains = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains" });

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
      className={`${russo.variable} ${oswald.variable} ${montserrat.variable} ${inter.variable} ${jetbrains.variable}`}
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
          <ConsentBanner websiteId={process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID} />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
