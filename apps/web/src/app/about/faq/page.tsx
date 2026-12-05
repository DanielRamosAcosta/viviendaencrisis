import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { pageMetadata } from "@/lib/seo";
import styles from "@/components/content/Content.module.css";
import { PageHeader } from "@/components/ui/PageHeader";

interface FaqItem {
  q: string;
  a: string;
}

export async function generateMetadata(): Promise<Metadata> {
  const [p, t] = await Promise.all([
    getTranslations("pages.aboutFaq"),
    getTranslations("content.faq"),
  ]);
  return pageMetadata({ title: p("title"), description: t("metaDescription"), path: "/about/faq" });
}

export default async function Page() {
  const [p, t] = await Promise.all([getTranslations("pages"), getTranslations("content.faq")]);
  const items = t.raw("items") as FaqItem[];
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((i) => ({
      "@type": "Question",
      name: i.q,
      acceptedAnswer: { "@type": "Answer", text: i.a },
    })),
  };
  return (
    <>
      <PageHeader
        title={p("aboutFaq.title")}
        lead={t("lead")}
        breadcrumbs={[{ label: p("about.title"), href: "/about" }, { label: p("aboutFaq.title") }]}
      />
      <div className={`container ${styles.body}`}>
        <div className={styles.faq}>
          {items.map((item) => (
            <details key={item.q}>
              <summary>
                <h2 className={styles.faqQ}>{item.q}</h2>
              </summary>
              <p>{item.a}</p>
            </details>
          ))}
        </div>
      </div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
    </>
  );
}
