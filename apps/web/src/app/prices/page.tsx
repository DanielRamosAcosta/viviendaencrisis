import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { LinkList } from "@/components/content/LinkList";
import styles from "@/components/content/Content.module.css";
import { PageHeader } from "@/components/ui/PageHeader";

const TOOLS = [
  { key: "evolution", href: "/prices/evolution" },
  { key: "compare", href: "/prices/compare" },
  { key: "map", href: "/prices/map" },
  { key: "affordability", href: "/prices/affordability" },
  { key: "ranking", href: "/prices/ranking" },
] as const;

export async function generateMetadata(): Promise<Metadata> {
  const [p, t] = await Promise.all([
    getTranslations("pages.prices"),
    getTranslations("content.prices"),
  ]);
  return {
    title: p("title"),
    description: t("metaDescription"),
    alternates: { canonical: "/prices" },
  };
}

export default async function Page() {
  const [p, t, tools] = await Promise.all([
    getTranslations("pages.prices"),
    getTranslations("content.prices"),
    getTranslations("landing.tools"),
  ]);
  return (
    <>
      <PageHeader title={p("title")} lead={t("lead")} breadcrumbs={[{ label: p("title") }]} />
      <div className={`container ${styles.body}`}>
        <LinkList
          items={TOOLS.map((tool) => ({
            href: tool.href,
            title: tools(`${tool.key}.title`),
            description: tools(`${tool.key}.description`),
          }))}
        />
      </div>
    </>
  );
}
