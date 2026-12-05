import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { pageMetadata } from "@/lib/seo";
import styles from "@/components/content/Content.module.css";
import { HubCards } from "@/components/content/HubCards";
import { loadHub } from "@/components/content/loadHub";
import { MoreInfo } from "@/components/content/MoreInfo";
import { PageHeader } from "@/components/ui/PageHeader";

export async function generateMetadata(): Promise<Metadata> {
  const [p, t] = await Promise.all([
    getTranslations("pages.data"),
    getTranslations("content.data"),
  ]);
  return pageMetadata({ title: p("title"), description: t("metaDescription"), path: "/data" });
}

export default async function Page() {
  const methodology = await getTranslations("content.methodology");
  const sources = (methodology.raw("sources") as unknown[]).length;
  const [p, { t, cards, more, moreTitle }] = await Promise.all([
    getTranslations("pages.data"),
    loadHub("data", [
      { key: "explorer", href: "/data/explorer", glyph: "explorer" },
      { key: "download", href: "/data/download", glyph: "download" },
      { key: "methodology", href: "/data/methodology", glyph: "methodology", count: sources },
    ]),
  ]);
  return (
    <>
      <PageHeader
        title={p("title")}
        lead={t("lead")}
        breadcrumbs={[{ label: p("title") }]}
        fragment="windows"
      />
      <div className={`container ${styles.body} ${styles.hub}`}>
        <HubCards cards={cards} />
        <MoreInfo id="data-more" title={moreTitle} items={more} />
      </div>
    </>
  );
}
