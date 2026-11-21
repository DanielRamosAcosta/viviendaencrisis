import { getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/Button";
import { formatNumber } from "@/lib/format";
import { getLandingStats } from "./landingStats";
import styles from "./Landing.module.css";

/** Black agitprop band with the harshest affordability figures. Renders nothing if the data is unavailable. */
export async function AffordabilityBand() {
  const [t, { rentEffortTop, saleEffortTop }] = await Promise.all([
    getTranslations("landing.band"),
    getLandingStats(),
  ]);
  if (rentEffortTop?.rentEffortPct == null || saleEffortTop?.saleEffortYears == null) return null;

  return (
    <section className={styles.band} aria-label={t("cta")}>
      <span className={styles.bandWedge} aria-hidden="true" />
      <div className={`container ${styles.bandInner}`}>
        <div className={styles.bandQuote}>
          <p className={styles.bandRent}>
            {t("rent", {
              zone: rentEffortTop.name,
              pct: formatNumber(rentEffortTop.rentEffortPct, 1),
            })}
          </p>
          <p className={styles.bandSale}>
            {t("sale", {
              zone: saleEffortTop.name,
              years: formatNumber(saleEffortTop.saleEffortYears, 1),
            })}
          </p>
        </div>
        <div className={styles.bandFoot}>
          <p className={styles.bandNote}>{t("note", { year: rentEffortTop.year })}</p>
          <Button href="/prices/affordability" arrow>
            {t("cta")}
          </Button>
        </div>
      </div>
    </section>
  );
}
