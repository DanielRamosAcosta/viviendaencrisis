import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { AgitpropBand } from "@/components/collage/AgitpropBand";
import { AffordabilityBand } from "@/components/landing/AffordabilityBand";
import { Hero } from "@/components/landing/Hero";
import { ForPros } from "@/components/landing/ForPros";
import { PosterWall } from "@/components/landing/PosterWall";
import { RegionPoster } from "@/components/landing/RegionPoster";
import { SourcesStrip } from "@/components/landing/SourcesStrip";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("landing");
  return {
    title: { absolute: t("metaTitle") },
    description: t("metaDescription"),
    alternates: { canonical: "/" },
  };
}

export default async function Page() {
  const t = await getTranslations("landing.bands");
  return (
    <>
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
