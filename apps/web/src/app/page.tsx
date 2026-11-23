import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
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

export default function Page() {
  return (
    <>
      <Hero />
      <RegionPoster />
      <PosterWall />
      <Suspense fallback={null}>
        <AffordabilityBand />
      </Suspense>
      <ForPros />
      <SourcesStrip />
    </>
  );
}
