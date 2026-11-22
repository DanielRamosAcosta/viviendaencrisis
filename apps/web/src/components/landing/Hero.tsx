import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/Button";
import heroImage from "../../../public/images/hero-agitprop.webp";
import styles from "./Hero.module.css";

/**
 * Agitprop hero. Text and image render statically (they carry the LCP); the constructivist planes
 * behind them are decorative: they enter once with a short cut-in and drift with the scroll
 * (CSS scroll-driven animations, static where unsupported or when reduced motion is requested).
 */
export async function Hero() {
  const t = await getTranslations("landing.hero");
  const ticker = t.raw("ticker") as string[];
  return (
    <section className={styles.hero} aria-labelledby="hero-title">
      <div className={styles.stage} aria-hidden="true">
        <div className={`${styles.layer} ${styles.deep}`}>
          <span className={`${styles.shape} ${styles.wedge}`} />
        </div>
        <div className={`${styles.layer} ${styles.mid}`}>
          <span className={`${styles.shape} ${styles.ring}`} />
          <span className={`${styles.shape} ${styles.bars}`} />
        </div>
        <div className={`${styles.layer} ${styles.near}`}>
          <span className={`${styles.shape} ${styles.disc}`} />
          <span className={`${styles.shape} ${styles.square}`} />
        </div>
      </div>

      <div className={`container ${styles.grid}`}>
        <div className={styles.copy}>
          <h1 id="hero-title" className={styles.title}>
            <span className={styles.line1}>{t("titleLine1")}</span>{" "}
            <span className={styles.line2}>{t("titleLine2")}</span>
          </h1>
          <p className={styles.lead}>{t("lead")}</p>
          <div className={styles.actions}>
            <Button href="/prices/map" size="lg" arrow>
              {t("ctaMap")}
            </Button>
            <Button href="/prices/evolution" size="lg" variant="secondary">
              {t("ctaEvolution")}
            </Button>
          </div>
        </div>
        <figure className={styles.figure}>
          <span className={styles.plane} aria-hidden="true" />
          <Image
            src={heroImage}
            alt={t("imageAlt")}
            preload
            placeholder="blur"
            sizes="(min-width: 1024px) 420px, (min-width: 640px) 50vw, 80vw"
            className={styles.image}
          />
        </figure>
      </div>

      <div className={styles.ticker} aria-hidden="true">
        <p className={styles.tickerTrack}>
          {[...ticker, ...ticker, ...ticker].map((word, i) => (
            <span key={`${word}-${i}`}>{word}</span>
          ))}
        </p>
      </div>
    </section>
  );
}
