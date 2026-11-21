import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { LinkList } from "@/components/content/LinkList";
import styles from "@/components/content/Content.module.css";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";

export async function generateMetadata(): Promise<Metadata> {
  const [p, t] = await Promise.all([
    getTranslations("pages.data"),
    getTranslations("content.data"),
  ]);
  return {
    title: p("title"),
    description: t("metaDescription"),
    alternates: { canonical: "/data" },
  };
}

export default async function Page() {
  const [p, t, nav] = await Promise.all([
    getTranslations("pages"),
    getTranslations("content.data"),
    getTranslations("nav"),
  ]);
  return (
    <>
      <PageHeader
        title={p("data.title")}
        lead={t("lead")}
        breadcrumbs={[{ label: p("data.title") }]}
      />
      <div className={`container ${styles.body}`}>
        <LinkList
          items={[
            { href: "/data/explorer", title: nav("dataExplorer"), description: t("explorer") },
            { href: "/data/download", title: nav("dataDownload"), description: t("download") },
            {
              href: "/data/methodology",
              title: nav("dataMethodology"),
              description: t("methodology"),
            },
          ]}
        />
        <div className={styles.aside}>
          <Notice tone="info" title={t("apiTitle")}>
            <p>
              {t("apiBody")} <Link href="/data/methodology#api">{nav("dataMethodology")}</Link>
            </p>
          </Notice>
        </div>
      </div>
    </>
  );
}
