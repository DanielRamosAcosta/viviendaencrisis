import type { StaticImageData } from "next/image";
import { Picture } from "@/components/ui/Picture";
import { Suspense, type ReactNode } from "react";
import { getTranslations } from "next-intl/server";
import { CountUp } from "@/components/ui/CountUp";
import { Skeleton } from "@/components/ui/Skeleton";
import stairsImage from "../../../public/images/poster-stairs.webp";
import keyImage from "../../../public/images/poster-key-fist.webp";
import { getLandingStats } from "./landingStats";
import { getPeriodFormatter } from "./period";
import styles from "./PosterWall.module.css";

const SIZES = "(min-width: 720px) 300px, 72vw";

function Poster({
  image,
  alt,
  flip,
  children,
}: {
  image: StaticImageData;
  alt: string;
  flip?: boolean;
  children: ReactNode;
}) {
  return (
    <article className={`${styles.poster} ${flip ? styles.flip : ""}`}>
      <figure className={styles.figure}>
        <Picture src={image} alt={alt} sizes={SIZES} placeholder="blur" className={styles.image} />
      </figure>
      <div className={styles.copy}>{children}</div>
    </article>
  );
}

/** Two pasted posters: an original illustration each, carrying one hard national figure. */
export async function PosterWall() {
  const t = await getTranslations("landing.posters");
  return (
    <section className={`container ${styles.wall}`} aria-labelledby="posters-title">
      <h2 id="posters-title" className={`${styles.title} print-rough`}>
        {t("title")}
      </h2>
      <div className={styles.grid}>
        <Suspense fallback={<PosterCopySkeleton image={stairsImage} alt={t("stairsAlt")} />}>
          <HpiPoster />
        </Suspense>
        <Suspense fallback={<PosterCopySkeleton image={keyImage} alt={t("keyAlt")} flip />}>
          <EffortPoster />
        </Suspense>
      </div>
    </section>
  );
}

function PosterCopySkeleton(props: { image: StaticImageData; alt: string; flip?: boolean }) {
  return (
    <Poster {...props}>
      <Skeleton height="4rem" width="60%" />
      <Skeleton lines={3} height="1.1rem" />
    </Poster>
  );
}

async function HpiPoster() {
  const [t, { hpi }, period] = await Promise.all([
    getTranslations("landing.posters"),
    getLandingStats(),
    getPeriodFormatter(),
  ]);
  const rise = hpi ? Math.round(hpi.value - 100) : null;
  return (
    <Poster image={stairsImage} alt={t("stairsAlt")}>
      {rise != null && hpi ? (
        <>
          <p className={styles.number}>
            <CountUp to={Math.abs(rise)} prefix={rise < 0 ? "−" : "+"} suffix=" %" />
          </p>
          <p className={styles.slogan}>
            {t(rise < 0 ? "hpiDown" : "hpiUp", { pct: Math.abs(rise) })}
          </p>
          <p className={styles.note}>{t("hpiNote", { period: period(hpi.year, hpi.period) })}</p>
        </>
      ) : (
        <p className={styles.slogan}>{t("fallback")}</p>
      )}
    </Poster>
  );
}

async function EffortPoster() {
  const [t, { affordabilityEs }] = await Promise.all([
    getTranslations("landing.posters"),
    getLandingStats(),
  ]);
  const years = affordabilityEs?.saleEffortYears;
  return (
    <Poster image={keyImage} alt={t("keyAlt")} flip>
      {years != null && affordabilityEs ? (
        <>
          <p className={styles.number}>
            <CountUp to={years} decimals={1} suffix={` ${t("years")}`} />
          </p>
          <p className={styles.slogan}>{t("effort")}</p>
          <p className={styles.note}>{t("effortNote", { year: affordabilityEs.year })}</p>
        </>
      ) : (
        <p className={styles.slogan}>{t("fallback")}</p>
      )}
    </Poster>
  );
}
