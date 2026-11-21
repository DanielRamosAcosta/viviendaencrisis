import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { AffordabilityBand } from "@/components/landing/AffordabilityBand";
import { Hero } from "@/components/landing/Hero";
import { SourcesStrip } from "@/components/landing/SourcesStrip";
import { StatsSection } from "@/components/landing/StatsSection";
import { ToolsSection } from "@/components/landing/ToolsSection";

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
      <StatsSection />
      <Suspense fallback={null}>
        <AffordabilityBand />
      </Suspense>
      <ToolsSection />
      <SourcesStrip />
    </>
  );
}
