import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import { Suspense } from "react";
import { API_ROUTES, GeoZone } from "@viviendaencrisis/shared";
import { getTranslations } from "next-intl/server";
import { pageMetadata } from "@/lib/seo";
import { z } from "zod";
import styles from "@/components/content/Content.module.css";
import { DownloadForm, type Zone } from "@/components/content/DownloadForm";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { Skeleton } from "@/components/ui/Skeleton";
import { api } from "@/lib/api";

async function getZones(level: "region" | "province"): Promise<Zone[] | null> {
  "use cache";
  try {
    const zones = await api(API_ROUTES.geo, z.array(GeoZone), {
      query: { level },
      signal: AbortSignal.timeout(6000),
    });
    cacheLife("days");
    return zones
      .map(({ code, name }) => ({ code, name }))
      .sort((a, b) => a.name.localeCompare(b.name, "es"));
  } catch {
    cacheLife("seconds");
    return null;
  }
}

export async function generateMetadata(): Promise<Metadata> {
  const [p, t] = await Promise.all([
    getTranslations("pages.dataDownload"),
    getTranslations("content.download"),
  ]);
  return pageMetadata({
    title: p("title"),
    description: t("metaDescription"),
    path: "/data/download",
  });
}

async function Form() {
  const [t, regions, provinces] = await Promise.all([
    getTranslations("content.download"),
    getZones("region"),
    getZones("province"),
  ]);
  if (!regions || !provinces) {
    return <Notice tone="error" title={t("loadError")} />;
  }
  return <DownloadForm regions={regions} provinces={provinces} minYear={1995} maxYear={2026} />;
}

export default async function Page() {
  const [p, t] = await Promise.all([getTranslations("pages"), getTranslations("content.download")]);
  return (
    <>
      <PageHeader
        title={p("dataDownload.title")}
        lead={t("lead")}
        breadcrumbs={[
          { label: p("data.title"), href: "/data" },
          { label: p("dataDownload.title") },
        ]}
      />
      <div className={`container ${styles.body}`}>
        <Suspense fallback={<Skeleton height="28rem" announce />}>
          <Form />
        </Suspense>
        <section
          className={styles.section}
          aria-labelledby="format"
          style={{ marginTop: "var(--space-16)" }}
        >
          <SectionHeader id="format" title={t("formatTitle")} />
          <div className="prose">
            <p>{t("formatBody")}</p>
            <p>
              <code>{t("columns")}</code>
            </p>
            <p>{t("licenseNote")}</p>
          </div>
        </section>
      </div>
    </>
  );
}
