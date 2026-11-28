import { Picture } from "@/components/ui/Picture";
import { getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/Button";
import { formatNumber } from "@/lib/format";
import crowdImage from "../../../public/images/poster-crowd.webp";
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
      <span className={`${styles.bandWedge} print-rough`} aria-hidden="true" />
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
        <figure className={styles.bandFigure}>
          <Picture
            src={crowdImage}
            alt={t("imageAlt")}
            sizes="(min-width: 1024px) 460px, 92vw"
            placeholder="blur"
            className={styles.bandImage}
          />
        </figure>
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
