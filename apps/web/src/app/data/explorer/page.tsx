import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { pageMetadata } from "@/lib/seo";
import { PageHeader } from "@/components/ui/PageHeader";
import { MunicipalityExplorer } from "@/components/maps/MunicipalityExplorer";
import styles from "@/components/maps/MapsPage.module.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("maps.explorer.page");
  return pageMetadata({ title: t("title"), description: t("description"), path: "/data/explorer" });
}

export default async function Page() {
  const t = await getTranslations("maps.explorer.page");
  const tp = await getTranslations("pages");
  return (
    <>
      <PageHeader
        title={t("title")}
        lead={t("lead")}
        breadcrumbs={[{ label: tp("data.title"), href: "/data" }, { label: t("title") }]}
      />
      <div className={`container ${styles.page}`}>
        <Suspense fallback={<div className={styles.fallback} aria-hidden="true" />}>
          <MunicipalityExplorer />
        </Suspense>
        <p className={styles.sources}>{t("sources")}</p>
      </div>
    </>
  );
}
