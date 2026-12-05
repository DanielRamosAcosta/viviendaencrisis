import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { pageMetadata } from "@/lib/seo";
import { ChartSkeleton } from "@/components/charts/ChartStates";
import { PricePage } from "@/components/charts/PricePage";
import type { SearchParams } from "@/lib/charts/params";
import { AffordabilityTrend, AffordabilityTrendFiltersSkeleton } from "./AffordabilityTrend";
import { AffordabilityFiltersSkeleton, AffordabilityView } from "./AffordabilityView";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("priceAffordability");
  return pageMetadata({
    title: t("title"),
    description: t("intro"),
    path: "/prices/affordability",
  });
}

export default async function Page({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const t = await getTranslations("priceAffordability");
  return (
    <PricePage navKey="pricesAffordability" title={t("title")} intro={t("intro")}>
      {/* Each fallback carries an inert copy of its form so the controls paint with the shell. */}
      <Suspense
        fallback={
          <>
            <AffordabilityTrendFiltersSkeleton />
            <ChartSkeleton rows={2} />
          </>
        }
      >
        <AffordabilityTrend searchParams={searchParams} />
      </Suspense>
      <Suspense
        fallback={
          <>
            <AffordabilityFiltersSkeleton />
            <ChartSkeleton />
          </>
        }
      >
        <AffordabilityView searchParams={searchParams} />
      </Suspense>
    </PricePage>
  );
}
