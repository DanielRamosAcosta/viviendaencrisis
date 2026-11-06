import Link from "next/link";
import { getTranslations } from "next-intl/server";
import styles from "./Footer.module.css";

export async function Footer() {
  const t = await getTranslations("footer");
  return (
    <footer className={styles.footer}>
      <div className={`container ${styles.inner}`}>
        <p>
          <strong>Vivienda en Crisis</strong> — {t("about")}
        </p>
        <p>
          {t("sources")} <Link href="/data/methodology">{t("methodology")}</Link> ·{" "}
          <Link href="/privacy">{t("privacy")}</Link>
        </p>
      </div>
    </footer>
  );
}
