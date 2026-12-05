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
    getTranslations("pages.prices"),
    getTranslations("content.prices"),
  ]);
  return pageMetadata({ title: p("title"), description: t("metaDescription"), path: "/prices" });
}

export default async function Page() {
  const [p, { t, cards, more, moreTitle }] = await Promise.all([
    getTranslations("pages.prices"),
    loadHub("prices", [
      { key: "map", href: "/prices/map", glyph: "map" },
      { key: "evolution", href: "/prices/evolution", glyph: "evolution" },
      { key: "compare", href: "/prices/compare", glyph: "compare" },
      { key: "affordability", href: "/prices/affordability", glyph: "affordability" },
      { key: "ranking", href: "/prices/ranking", glyph: "ranking" },
    ]),
  ]);
  return (
    <>
      <PageHeader
        title={p("title")}
        lead={t("lead")}
        breadcrumbs={[{ label: p("title") }]}
        fragment="handKeys"
      />
      <div className={`container ${styles.body} ${styles.hub}`}>
        <HubCards cards={cards} />
        <MoreInfo id="prices-more" title={moreTitle} items={more} />
      </div>
    </>
  );
}
