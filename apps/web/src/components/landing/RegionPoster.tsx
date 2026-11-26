import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { Skeleton } from "@/components/ui/Skeleton";
import { getRegionData } from "./regionData";
import { mostStriking } from "./regionFacts";
import { RegionPosterClient } from "./RegionPosterClient";
import styles from "./RegionPoster.module.css";

/**
 * "¿Dónde vives?": the hero figures, made personal. The default (national figures plus the most striking
 * region) is server-rendered; picking a region swaps the figures client-side from the same payload,
 * inside slots of reserved height.
 */
export async function RegionPoster() {
  const t = await getTranslations("landing.region");
  return (
    <section id="donde-vives" className={styles.poster} aria-labelledby="region-title">
      <span className={`${styles.wedge} print-rough`} aria-hidden="true" />
      <div className={`container ${styles.inner}`}>
        <h2 id="region-title" className={`${styles.title} print-rough`}>
          {t("title")}
        </h2>
        <p className={styles.lead}>{t("lead")}</p>
        <Suspense fallback={<RegionPosterSkeleton />}>
          <RegionPosterData />
        </Suspense>
        <p className={styles.sources}>{t("sources")}</p>
      </div>
    </section>
  );
}

async function RegionPosterData() {
  const { regions, national } = await getRegionData();
  const featured = mostStriking(Object.values(regions))?.code ?? null;
  return <RegionPosterClient regions={regions} national={national} featured={featured} />;
}

function RegionPosterSkeleton() {
  return (
    <>
      <div className={styles.controls}>
        <Skeleton height="4.75rem" width="min(100%, 22rem)" announce />
      </div>
      <p className={styles.kicker} />
      <ol className={styles.statements}>
        {[0, 1, 2, 3].map((i) => (
          <li key={i} className={styles.statement}>
            <Skeleton height="3.5rem" width="60%" />
            <Skeleton lines={3} height="1rem" />
          </li>
        ))}
      </ol>
      <p className={styles.national} />
    </>
  );
}
