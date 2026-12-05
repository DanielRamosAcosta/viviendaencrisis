import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { pageMetadata } from "@/lib/seo";
import { ChartSkeleton } from "@/components/charts/ChartStates";
import { PricePage } from "@/components/charts/PricePage";
import type { SearchParams } from "@/lib/charts/params";
import { RankingFiltersSkeleton, RankingView } from "./RankingView";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("priceRanking");
  return pageMetadata({ title: t("title"), description: t("intro"), path: "/prices/ranking" });
}

export default async function Page({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const t = await getTranslations("priceRanking");
  return (
    <PricePage navKey="pricesRanking" title={t("title")} intro={t("intro")}>
      {/* The fallback carries an inert copy of the form so the controls paint with the shell. */}
      <Suspense
        fallback={
          <>
            <RankingFiltersSkeleton />
            <ChartSkeleton />
          </>
        }
      >
        <RankingView searchParams={searchParams} />
      </Suspense>
    </PricePage>
  );
}
