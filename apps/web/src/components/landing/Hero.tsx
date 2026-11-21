import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/Button";
import heroImage from "../../../public/images/hero-agitprop.webp";
import styles from "./Hero.module.css";

/** Agitprop hero: two-line slogan, lead, CTAs and the original constructivist illustration. */
export async function Hero() {
  const t = await getTranslations("landing.hero");
  return (
    <section className={styles.hero} aria-labelledby="hero-title">
      <span className={styles.wedge} aria-hidden="true" />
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
          <Image
            src={heroImage}
            alt={t("imageAlt")}
            preload
            placeholder="blur"
            sizes="(min-width: 1024px) 440px, (min-width: 640px) 50vw, 90vw"
            className={styles.image}
          />
        </figure>
      </div>
    </section>
  );
}
