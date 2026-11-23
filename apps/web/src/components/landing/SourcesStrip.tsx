import Link from "next/link";
import { getTranslations } from "next-intl/server";
import styles from "./Landing.module.css";

const SOURCES = [
  {
    key: "mivau",
    abbr: "MIVAU",
    url: "https://serpavi.mivau.gob.es/",
  },
  { key: "ine", abbr: "INE", url: "https://www.ine.es/" },
  { key: "ign", abbr: "IGN", url: "https://www.ign.es/" },
] as const;

/** Small secondary credibility strip: where the numbers come from. */
export async function SourcesStrip() {
  const t = await getTranslations("landing.sources");
  return (
    <aside className={`container ${styles.sources}`} aria-label={t("title")}>
      <p className={styles.sourcesLabel}>{t("title")}</p>
      <ul className={styles.sourceList}>
        {SOURCES.map((s) => (
          <li key={s.key}>
            <a href={s.url}>
              <abbr title={t(`${s.key}Name`)}>{s.abbr}</abbr>
              <span className="visually-hidden"> — {t(`${s.key}Name`)}</span>
            </a>
          </li>
        ))}
      </ul>
      <p>
        <Link href="/data/methodology">{t("methodology")}</Link>
      </p>
    </aside>
  );
}
