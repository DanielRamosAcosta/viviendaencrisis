import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { ChartSkeleton } from "@/components/charts/ChartStates";
import { PricePage } from "@/components/charts/PricePage";
import type { SearchParams } from "@/lib/charts/params";
import { EvolutionView } from "./EvolutionView";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("priceEvolution");
  return {
    title: t("title"),
    description: t("intro"),
    alternates: { canonical: "/prices/evolution" },
  };
}

export default async function Page({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const t = await getTranslations("priceEvolution");
  return (
    <PricePage navKey="pricesEvolution" title={t("title")} intro={t("intro")}>
      <Suspense fallback={<ChartSkeleton />}>
        <EvolutionView searchParams={searchParams} />
      </Suspense>
    </PricePage>
  );
}
