import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { ChartSkeleton } from "@/components/charts/ChartStates";
import { PricePage } from "@/components/charts/PricePage";
import type { SearchParams } from "@/lib/charts/params";
import { AffordabilityTrend } from "./AffordabilityTrend";
import { AffordabilityView } from "./AffordabilityView";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("priceAffordability");
  return {
    title: t("title"),
    description: t("intro"),
    alternates: { canonical: "/prices/affordability" },
  };
}

export default async function Page({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const t = await getTranslations("priceAffordability");
  return (
    <PricePage navKey="pricesAffordability" title={t("title")} intro={t("intro")}>
      <Suspense fallback={<ChartSkeleton rows={2} />}>
        <AffordabilityTrend searchParams={searchParams} />
      </Suspense>
      <Suspense fallback={<ChartSkeleton />}>
        <AffordabilityView searchParams={searchParams} />
      </Suspense>
    </PricePage>
  );
}
