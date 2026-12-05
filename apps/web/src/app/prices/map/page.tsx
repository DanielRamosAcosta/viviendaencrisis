import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { pageMetadata } from "@/lib/seo";
import { PageHeader } from "@/components/ui/PageHeader";
import { MapExplorer } from "@/components/maps/MapExplorer";
import { MapExplorerSkeleton } from "@/components/maps/MapExplorerSkeleton";
import styles from "@/components/maps/MapsPage.module.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("maps.page");
  return pageMetadata({ title: t("title"), description: t("description"), path: "/prices/map" });
}

export default async function Page() {
  const t = await getTranslations("maps.page");
  const tp = await getTranslations("pages");
  return (
    <>
      <PageHeader
        title={t("title")}
        lead={t("lead")}
        breadcrumbs={[{ label: tp("prices.title"), href: "/prices" }, { label: t("title") }]}
      />
      <div className={`container ${styles.page}`}>
        {/* useSearchParams reads the URL at request time: the skeleton is the prerendered static shell. */}
        <Suspense fallback={<MapExplorerSkeleton />}>
          <MapExplorer />
        </Suspense>
        <p className={styles.sources}>{t("sources")}</p>
      </div>
    </>
  );
}
