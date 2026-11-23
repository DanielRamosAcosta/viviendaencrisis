import { getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/Button";
import styles from "./Landing.module.css";

/** Compact pointer to the data tools: the home speaks to the public, the tools to professionals. */
export async function ForPros() {
  const t = await getTranslations("landing.pros");
  return (
    <section className={`container ${styles.section}`} aria-labelledby="pros-title">
      <div className={styles.pros}>
        <div>
          <h2 id="pros-title" className={styles.prosTitle}>
            {t("title")}
          </h2>
          <p className={styles.prosText}>{t("text")}</p>
        </div>
        <div className={styles.prosLinks}>
          <Button href="/prices" variant="secondary" arrow>
            {t("prices")}
          </Button>
          <Button href="/data" variant="outline" arrow>
            {t("data")}
          </Button>
        </div>
      </div>
    </section>
  );
}
