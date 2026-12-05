import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { pageMetadata } from "@/lib/seo";
import styles from "@/components/content/Content.module.css";
import { PageHeader } from "@/components/ui/PageHeader";

interface GlossaryItem {
  term: string;
  def: string;
}

export async function generateMetadata(): Promise<Metadata> {
  const [p, t] = await Promise.all([
    getTranslations("pages.aboutGlossary"),
    getTranslations("content.glossary"),
  ]);
  return pageMetadata({
    title: p("title"),
    description: t("metaDescription"),
    path: "/about/glossary",
  });
}

export default async function Page() {
  const [p, t] = await Promise.all([getTranslations("pages"), getTranslations("content.glossary")]);
  const items = t.raw("items") as GlossaryItem[];
  return (
    <>
      <PageHeader
        title={p("aboutGlossary.title")}
        lead={t("lead")}
        breadcrumbs={[
          { label: p("about.title"), href: "/about" },
          { label: p("aboutGlossary.title") },
        ]}
      />
      <div className={`container ${styles.body}`}>
        <dl className={styles.glossary}>
          {items.map((item) => (
            <div key={item.term}>
              <dt>{item.term}</dt>
              <dd>{item.def}</dd>
            </div>
          ))}
        </dl>
      </div>
    </>
  );
}
