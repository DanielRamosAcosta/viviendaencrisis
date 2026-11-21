import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { LinkList } from "@/components/content/LinkList";
import styles from "@/components/content/Content.module.css";
import { PageHeader } from "@/components/ui/PageHeader";

export async function generateMetadata(): Promise<Metadata> {
  const [p, t] = await Promise.all([
    getTranslations("pages.about"),
    getTranslations("content.about"),
  ]);
  return {
    title: p("title"),
    description: t("metaDescription"),
    alternates: { canonical: "/about" },
  };
}

export default async function Page() {
  const [p, t, nav] = await Promise.all([
    getTranslations("pages"),
    getTranslations("content.about"),
    getTranslations("nav"),
  ]);
  return (
    <>
      <PageHeader
        title={p("about.title")}
        lead={t("lead")}
        breadcrumbs={[{ label: p("about.title") }]}
      />
      <div className={`container ${styles.body}`}>
        <LinkList
          items={[
            { href: "/about/project", title: nav("aboutProject"), description: t("project") },
            { href: "/about/faq", title: nav("aboutFaq"), description: t("faq") },
            { href: "/about/glossary", title: nav("aboutGlossary"), description: t("glossary") },
            { href: "/privacy", title: p("privacy.title"), description: t("privacy") },
          ]}
        />
      </div>
    </>
  );
}
