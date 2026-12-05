import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { pageMetadata, siteJsonLd } from "@/lib/seo";
import { AgitpropBand } from "@/components/collage/AgitpropBand";
import { AffordabilityBand } from "@/components/landing/AffordabilityBand";
import { Hero } from "@/components/landing/Hero";
import { ForPros } from "@/components/landing/ForPros";
import { PosterWall } from "@/components/landing/PosterWall";
import { RegionPoster } from "@/components/landing/RegionPoster";
import { SourcesStrip } from "@/components/landing/SourcesStrip";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("landing");
  return pageMetadata({
    title: t("metaTitle"),
    description: t("metaDescription"),
    path: "/",
    absoluteTitle: true,
  });
}

export default async function Page() {
  const [t, common] = await Promise.all([
    getTranslations("landing.bands"),
    getTranslations("common"),
  ]);
  return (
    <>
      <script
        type="application/ld+json"
        // JSON.stringify output from constants only; `<` escaped so the payload cannot close the script tag.
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(siteJsonLd(common("siteDescription"))).replace(/</g, "\\u003c"),
        }}
      />
      <Hero />
      <RegionPoster />
      <AgitpropBand slogan={t("roof")} fragment="fist" />
      <PosterWall />
      <Suspense fallback={null}>
        <AffordabilityBand />
      </Suspense>
      <AgitpropBand slogan={t("data")} fragment="forRent" flip />
      <ForPros />
      <SourcesStrip />
    </>
  );
}
