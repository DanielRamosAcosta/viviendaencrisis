import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { pageMetadata } from "@/lib/seo";
import { ChartSkeleton } from "@/components/charts/ChartStates";
import { PricePage } from "@/components/charts/PricePage";
import { FilterScope, PendingArea } from "@/components/filters/FilterForm";
import type { SearchParams } from "@/lib/charts/params";
import {
  EvolutionFilters,
  EvolutionFiltersSkeleton,
  EvolutionResults,
  PATH,
} from "./EvolutionView";

/** Line chart area (svgWrap height) plus its legend, source and data-table summary. */
const LINE_FIGURE_HEIGHT = "calc(clamp(260px, 52vw, 420px) + 152px)";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("priceEvolution");
  return pageMetadata({ title: t("title"), description: t("intro"), path: "/prices/evolution" });
}

export default async function Page({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const t = await getTranslations("priceEvolution");
  return (
    <PricePage navKey="pricesEvolution" title={t("title")} intro={t("intro")}>
      {/* The form paints with the static shell (placeholder of identical size); only the chart streams. */}
      <FilterScope action={PATH}>
        <Suspense fallback={<EvolutionFiltersSkeleton />}>
          <EvolutionFilters searchParams={searchParams} />
        </Suspense>
        <PendingArea>
          <Suspense fallback={<ChartSkeleton chartHeight={LINE_FIGURE_HEIGHT} />}>
            <EvolutionResults searchParams={searchParams} />
          </Suspense>
        </PendingArea>
      </FilterScope>
    </PricePage>
  );
}
