import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { pageMetadata } from "@/lib/seo";
import styles from "@/components/content/Content.module.css";
import { DataTable } from "@/components/ui/DataTable";
import { PageHeader } from "@/components/ui/PageHeader";
import { SectionHeader } from "@/components/ui/SectionHeader";

interface Source {
  name: string;
  publisher: string;
  url: string;
  indicator: string;
  levels: string;
  coverage: string;
  license: string;
}

const INDICATORS = [
  { key: "sale" },
  { key: "rent" },
  { key: "hpi" },
  { key: "yoy", formula: true },
  { key: "rentEffort", formula: true },
  { key: "saleEffort", formula: true },
] as const;

export async function generateMetadata(): Promise<Metadata> {
  const [p, t] = await Promise.all([
    getTranslations("pages.dataMethodology"),
    getTranslations("content.methodology"),
  ]);
  return pageMetadata({
    title: p("title"),
    description: t("metaDescription"),
    path: "/data/methodology",
  });
}

export default async function Page() {
  const [p, t] = await Promise.all([
    getTranslations("pages"),
    getTranslations("content.methodology"),
  ]);
  const sources = t.raw("sources") as Source[];
  const toc = [
    { id: "principles", label: t("principlesTitle") },
    { id: "sources", label: t("sourcesTitle") },
    { id: "indicators", label: t("indicatorsTitle") },
    { id: "limits", label: t("limitsTitle") },
    { id: "api", label: t("apiTitle") },
    { id: "cite", label: t("citeTitle") },
  ];

  return (
    <>
      <PageHeader
        title={p("dataMethodology.title")}
        lead={t("lead")}
        breadcrumbs={[
          { label: p("data.title"), href: "/data" },
          { label: p("dataMethodology.title") },
        ]}
      />
      <div className={`container ${styles.body} ${styles.withToc}`}>
        <nav className={styles.toc} aria-labelledby="toc-title">
          <p id="toc-title">{t("tocLabel")}</p>
          <ol>
            {toc.map((item) => (
              <li key={item.id}>
                <a href={`#${item.id}`}>{item.label}</a>
              </li>
            ))}
          </ol>
        </nav>

        <div>
          <section id="principles" className={styles.section} aria-labelledby="principles-title">
            <SectionHeader id="principles-title" title={t("principlesTitle")} />
            <ul className={styles.checklist}>
              {(t.raw("principles") as string[]).map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>

          <section id="sources" className={styles.section} aria-labelledby="sources-title">
            <SectionHeader id="sources-title" title={t("sourcesTitle")} />
            <DataTable
              wrap
              caption={t("sourcesCaption")}
              rows={sources}
              rowKey={(s) => s.name}
              columns={[
                {
                  key: "source",
                  header: t("colSource"),
                  rowHeader: true,
                  cell: (s) => (
                    <>
                      <a href={s.url}>{s.name}</a>
                      <br />
                      <span style={{ fontWeight: 400 }}>{s.publisher}</span>
                    </>
                  ),
                },
                { key: "indicator", header: t("colIndicator"), cell: (s) => s.indicator },
                { key: "levels", header: t("colLevels"), cell: (s) => s.levels },
                { key: "coverage", header: t("colCoverage"), cell: (s) => s.coverage },
                { key: "license", header: t("colLicense"), cell: (s) => s.license },
              ]}
            />
          </section>

          <section id="indicators" className={styles.section} aria-labelledby="indicators-title">
            <SectionHeader id="indicators-title" title={t("indicatorsTitle")} />
            {INDICATORS.map((ind) => (
              <div key={ind.key} className={styles.indicator}>
                <h3>{t(`${ind.key}Title`)}</h3>
                {"formula" in ind ? (
                  <p className={styles.formula}>
                    <code>{t(`${ind.key}Formula`)}</code>
                  </p>
                ) : null}
                {ind.key !== "yoy" ? <p>{t(`${ind.key}Body`)}</p> : null}
              </div>
            ))}
            <p className="prose" style={{ marginTop: "var(--space-8)" }}>
              {t("effortNote")}
            </p>
          </section>

          <section id="limits" className={styles.section} aria-labelledby="limits-title">
            <SectionHeader id="limits-title" title={t("limitsTitle")} />
            <ul className={styles.checklist}>
              {(t.raw("limits") as string[]).map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>

          <section id="api" className={styles.section} aria-labelledby="api-title">
            <SectionHeader id="api-title" title={t("apiTitle")} />
            <p className="prose">{t("apiBody")}</p>
            <ul className={styles.code}>
              {(t.raw("apiEndpoints") as string[]).map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>

          <section id="cite" className={styles.section} aria-labelledby="cite-title">
            <SectionHeader id="cite-title" title={t("citeTitle")} />
            <p className="prose">{t("citeBody")}</p>
          </section>
        </div>
      </div>
    </>
  );
}
