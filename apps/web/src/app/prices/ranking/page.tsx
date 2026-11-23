import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { ChartSkeleton } from "@/components/charts/ChartStates";
import { PricePage } from "@/components/charts/PricePage";
import type { SearchParams } from "@/lib/charts/params";
import { RankingView } from "./RankingView";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("priceRanking");
  return {
    title: t("title"),
    description: t("intro"),
    alternates: { canonical: "/prices/ranking" },
  };
}

export default async function Page({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const t = await getTranslations("priceRanking");
  return (
    <PricePage navKey="pricesRanking" title={t("title")} intro={t("intro")}>
      <Suspense fallback={<ChartSkeleton />}>
        <RankingView searchParams={searchParams} />
      </Suspense>
    </PricePage>
  );
}
