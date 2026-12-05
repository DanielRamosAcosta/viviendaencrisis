import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { pageMetadata } from "@/lib/seo";
import { ConsentPreferencesButton } from "@/components/consent/ConsentPreferencesButton";
import styles from "@/components/content/Content.module.css";
import { buttonClassName } from "@/components/ui/Button";
import { DataTable } from "@/components/ui/DataTable";
import { PageHeader } from "@/components/ui/PageHeader";
import { SectionHeader } from "@/components/ui/SectionHeader";

const CONTACT_EMAIL = "privacidad@viviendaencrisis.com";
const AEPD_URL = "https://www.aepd.es/";

interface Row {
  data: string;
  purpose: string;
  basis: string;
  retention: string;
  /** Optional link backing the retention statement. */
  url?: string;
}

export async function generateMetadata(): Promise<Metadata> {
  const [p, t] = await Promise.all([getTranslations("pages.privacy"), getTranslations("privacy")]);
  return pageMetadata({ title: p("title"), description: t("metaDescription"), path: "/privacy" });
}

export default async function Page() {
  const [p, t] = await Promise.all([getTranslations("pages.privacy"), getTranslations("privacy")]);
  const list = (key: string) => (
    <ul className={styles.checklist}>
      {(t.raw(key) as string[]).map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );

  return (
    <>
      <PageHeader title={p("title")} lead={t("lead")} breadcrumbs={[{ label: p("title") }]}>
        <p>{t("updated")}</p>
      </PageHeader>
      <div className={`container ${styles.body}`}>
        <section className={styles.section} aria-labelledby="summary">
          <SectionHeader id="summary" title={t("summaryTitle")} />
          {list("summary")}
        </section>

        <section className={styles.section} aria-labelledby="controller">
          <SectionHeader id="controller" title={t("controllerTitle")} />
          <div className="prose">
            <p>{t("controllerBody")}</p>
            <p>
              {t("contactBody")} <a href={`mailto:${CONTACT_EMAIL}`}>{t("contactLink")}</a>
            </p>
          </div>
        </section>

        <section className={styles.section} aria-labelledby="data">
          <SectionHeader id="data" title={t("dataTitle")} />
          <DataTable
            wrap
            caption={t("dataCaption")}
            rows={t.raw("rows") as Row[]}
            rowKey={(r) => r.data}
            columns={[
              { key: "data", header: t("colData"), cell: (r) => r.data, rowHeader: true },
              { key: "purpose", header: t("colPurpose"), cell: (r) => r.purpose },
              { key: "basis", header: t("colBasis"), cell: (r) => r.basis },
              {
                key: "retention",
                header: t("colRetention"),
                cell: (r) => (r.url ? <a href={r.url}>{r.retention}</a> : r.retention),
              },
            ]}
          />
        </section>

        <section id="cookies" className={styles.section} aria-labelledby="cookies-title">
          <SectionHeader id="cookies-title" title={t("cookiesTitle")} />
          <div className="prose">
            <p>{t("cookiesBody")}</p>
            <p>{t("cookiesChange")}</p>
          </div>
          <div className={styles.actions}>
            <ConsentPreferencesButton className={buttonClassName("secondary")} />
          </div>
        </section>

        <section className={styles.section} aria-labelledby="providers">
          <SectionHeader id="providers" title={t("providersTitle")} />
          {list("providers")}
          <p className="prose" style={{ marginTop: "var(--space-6)" }}>
            {t("providersNote")}
          </p>
        </section>

        <section className={styles.section} aria-labelledby="rights">
          <SectionHeader id="rights" title={t("rightsTitle")} />
          <div className="prose">
            <p>{t("rightsBody")}</p>
            <p>
              {t("complaintBody")} <a href={AEPD_URL}>{t("complaintLink")}</a>
            </p>
          </div>
        </section>

        <section className={styles.section} aria-labelledby="minors">
          <SectionHeader id="minors" title={t("minorsTitle")} />
          <p className="prose">{t("minorsBody")}</p>
        </section>
      </div>
    </>
  );
}
