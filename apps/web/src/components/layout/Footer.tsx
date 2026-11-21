import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { ConsentPreferencesButton } from "@/components/consent/ConsentPreferencesButton";
import { NAV_ITEMS } from "@/lib/nav";
import { BrandMark } from "./BrandMark";
import styles from "./Footer.module.css";

const REPO_URL = "https://github.com/DanielRamosAcosta/viviendaencrisis";

export async function Footer() {
  const t = await getTranslations("footer");
  const nav = await getTranslations("nav");
  return (
    <footer className={styles.footer}>
      <div className={`container ${styles.inner}`}>
        <div className={styles.brandCol}>
          <p className={styles.brand}>
            <BrandMark size={28} className={styles.mark} />
            <span>
              {nav("brand")} <span className={styles.accent}>{nav("brandAccent")}</span>
            </span>
          </p>
          <p className={styles.slogan}>{t("slogan")}</p>
          <p>{t("about")}</p>
        </div>

        <nav aria-label={t("sitemapLabel")} className={styles.sitemap}>
          {NAV_ITEMS.map((item) => (
            <div key={item.href}>
              <p className={styles.colTitle}>
                <Link href={item.href}>{nav(item.key)}</Link>
              </p>
              <ul>
                {item.children?.map((c) => (
                  <li key={c.href}>
                    <Link href={c.href}>{nav(c.key)}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        <div className={styles.legal}>
          <p>{t("sources")}</p>
          <p>{t("license")}</p>
          <ul aria-label={t("legalLabel")}>
            <li>
              <Link href="/data/methodology">{t("methodology")}</Link>
            </li>
            <li>
              <Link href="/privacy">{t("privacy")}</Link>
            </li>
            <li>
              <ConsentPreferencesButton className={styles.linkButton} />
            </li>
            <li>
              <a href={REPO_URL}>{t("sourceCode")}</a>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
