import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import { siteUrl } from "@/lib/site";

export const SITE_NAME = "Vivienda en Crisis";
export const REPO_URL = "https://github.com/DanielRamosAcosta/viviendaencrisis";

const OG_LOCALE: Partial<Record<string, string>> = { es: "es_ES", en: "en_GB" };

// Explicit because a page-level `openGraph`/`twitter` replaces the layout's (shallow merge), file-based images included.
const OG_IMAGE = {
  url: "/opengraph-image.jpg",
  width: 1200,
  height: 630,
  alt: "Cartel de estilo constructivista con el título «Vivienda en Crisis» y bloques de viviendas atravesados por una flecha roja ascendente.",
};

export const ogLocale = (locale: string) => OG_LOCALE[locale] ?? "es_ES";

/**
 * Metadata for a public page: title, description, canonical, and Open Graph / Twitter cards carrying the same
 * title and description (Next does not copy them from the page's own `title`/`description`).
 */
export async function pageMetadata({
  title,
  description,
  path,
  absoluteTitle = false,
}: {
  title: string;
  description: string;
  path: string;
  absoluteTitle?: boolean;
}): Promise<Metadata> {
  const locale = await getLocale();
  const socialTitle = absoluteTitle ? title : `${title} · ${SITE_NAME}`;
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      locale: ogLocale(locale),
      url: path,
      title: socialTitle,
      description,
      images: [OG_IMAGE],
    },
    twitter: {
      card: "summary_large_image",
      title: socialTitle,
      description,
      images: [{ url: "/twitter-image.jpg", alt: OG_IMAGE.alt }],
    },
  };
}

/** schema.org graph for the home page: the site, its publisher and the open dataset it serves. */
export function siteJsonLd(description: string) {
  const url = siteUrl();
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${url}/#website`,
        url,
        name: SITE_NAME,
        description,
        inLanguage: ["es", "en"],
        publisher: { "@id": `${url}/#org` },
      },
      {
        "@type": "Organization",
        "@id": `${url}/#org`,
        name: SITE_NAME,
        url,
        logo: `${url}/icons/icon-512.png`,
        sameAs: [REPO_URL],
      },
      {
        "@type": "Dataset",
        "@id": `${url}/#dataset`,
        name: "Precios de la vivienda en España: alquiler, compraventa y asequibilidad",
        description:
          "Series de precios de alquiler (SERPAVI) y compraventa (valor tasado, MIVAU), índice de precios de vivienda (INE) e ingresos de los hogares (INE, ADRH) por comunidad autónoma, provincia y municipio, con indicadores de esfuerzo.",
        url: `${url}/data`,
        keywords: [
          "vivienda",
          "alquiler",
          "compraventa",
          "precio por m²",
          "España",
          "datos abiertos",
        ],
        isAccessibleForFree: true,
        spatialCoverage: { "@type": "Place", name: "España" },
        creator: { "@id": `${url}/#org` },
        distribution: [
          {
            "@type": "DataDownload",
            encodingFormat: "text/csv",
            contentUrl: `${url}/data/download`,
          },
        ],
      },
    ],
  };
}
