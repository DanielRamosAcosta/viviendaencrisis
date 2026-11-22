import { getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/Button";
import { SectionHeader } from "@/components/ui/SectionHeader";
import styles from "./Landing.module.css";

const SOURCES = [
  {
    key: "mivau",
    abbr: "MIVAU",
    url: "https://www.mivau.gob.es/vivienda/alquila-bien-es-tu-derecho/serpavi",
  },
  { key: "ine", abbr: "INE", url: "https://www.ine.es/" },
  { key: "ign", abbr: "IGN", url: "https://www.ign.es/" },
] as const;

export async function SourcesStrip() {
  const t = await getTranslations("landing.sources");
  return (
    <section className={`container ${styles.section}`} aria-labelledby="sources-title">
      <SectionHeader id="sources-title" title={t("title")} description={t("description")} />
      <ul className={`${styles.sources} ${styles.reveal}`}>
        {SOURCES.map((s) => (
          <li key={s.key} className={styles.source}>
            <a href={s.url} className={styles.sourceAbbr}>
              <abbr title={t(`${s.key}Name`)}>{s.abbr}</abbr>
              <span className="visually-hidden"> — {t(`${s.key}Name`)}</span>
            </a>
            <p className={styles.sourceName}>{t(`${s.key}Name`)}</p>
            <p>{t(s.key)}</p>
          </li>
        ))}
      </ul>
      <div className={styles.sourceActions}>
        <Button href="/data/methodology" variant="outline">
          {t("methodology")}
        </Button>
        <Button href="/data/download" variant="secondary" arrow>
          {t("download")}
        </Button>
      </div>
    </section>
  );
}
