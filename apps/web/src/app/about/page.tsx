import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { pageMetadata } from "@/lib/seo";
import styles from "@/components/content/Content.module.css";
import { HubCards } from "@/components/content/HubCards";
import { loadHub } from "@/components/content/loadHub";
import { PageHeader } from "@/components/ui/PageHeader";

export async function generateMetadata(): Promise<Metadata> {
  const [p, t] = await Promise.all([
    getTranslations("pages.about"),
    getTranslations("content.about"),
  ]);
  return pageMetadata({ title: p("title"), description: t("metaDescription"), path: "/about" });
}

export default async function Page() {
  const content = await getTranslations("content");
  const faq = (content.raw("faq.items") as unknown[]).length;
  const glossary = (content.raw("glossary.items") as unknown[]).length;
  const [p, { t, cards }] = await Promise.all([
    getTranslations("pages.about"),
    loadHub("about", [
      { key: "project", href: "/about/project", glyph: "project" },
      { key: "faq", href: "/about/faq", glyph: "faq", count: faq },
      { key: "glossary", href: "/about/glossary", glyph: "glossary", count: glossary },
      { key: "privacy", href: "/privacy", glyph: "privacy" },
    ]),
  ]);
  return (
    <>
      <PageHeader
        title={p("title")}
        lead={t("lead")}
        breadcrumbs={[{ label: p("title") }]}
        fragment="fist"
      />
      <div className={`container ${styles.body} ${styles.hub}`}>
        <HubCards cards={cards} />
      </div>
    </>
  );
}
