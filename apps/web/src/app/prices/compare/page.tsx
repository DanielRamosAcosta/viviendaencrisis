import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { pageMetadata } from "@/lib/seo";
import { ChartSkeleton } from "@/components/charts/ChartStates";
import { PricePage } from "@/components/charts/PricePage";
import type { SearchParams } from "@/lib/charts/params";
import { CompareFiltersSkeleton, CompareView } from "./CompareView";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("priceCompare");
  return pageMetadata({ title: t("title"), description: t("intro"), path: "/prices/compare" });
}

export default async function Page({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const t = await getTranslations("priceCompare");
  return (
    <PricePage navKey="pricesCompare" title={t("title")} intro={t("intro")}>
      {/* The fallback carries an inert copy of the form so the controls paint with the shell. */}
      <Suspense
        fallback={
          <>
            <CompareFiltersSkeleton />
            <ChartSkeleton rows={2} />
          </>
        }
      >
        <CompareView searchParams={searchParams} />
      </Suspense>
    </PricePage>
  );
}
