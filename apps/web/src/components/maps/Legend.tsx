import { useTranslations } from "next-intl";
import { scaleStep, type ClassRange } from "@/lib/maps/classify";
import { formatRange, type MapMetric } from "@/lib/maps/indicators";
import styles from "./Legend.module.css";

interface LegendProps {
  ranges: readonly ClassRange[];
  metric: MapMetric;
  /** Zones without data in the current view. */
  missing: number;
  /** Why zones may lack data for this metric and level (source coverage). */
  why: string;
}

/** Typographic legend: one swatch per quantile class with its range, plus the "no data" pattern. */
export function Legend({ ranges, metric, missing, why }: LegendProps) {
  const t = useTranslations("maps");
  return (
    <figure className={styles.legend} aria-labelledby="map-legend-title">
      <figcaption id="map-legend-title" className={styles.title}>
        {t(`metrics.${metric.id}`)}{" "}
        <span className={styles.unit}>({t(`units.${metric.unit}`)})</span>
      </figcaption>
      {ranges.length === 0 ? (
        <p className={styles.empty}>{t("legend.empty")}</p>
      ) : (
        <ol className={styles.list}>
          {ranges.map((r, i) => (
            <li key={`${r.min}-${r.max}`}>
              <span
                className={styles.swatch}
                style={{ background: `var(--scale-${scaleStep(i, ranges.length)})` }}
              />
              <span className={styles.range}>{formatRange(r.min, r.max, metric)}</span>
            </li>
          ))}
        </ol>
      )}
      <p className={styles.noData}>
        <span className={`${styles.swatch} ${styles.hatch}`} />
        <span>{t("legend.noData", { count: missing })}</span>
      </p>
      {missing > 0 && <p className={styles.why}>{why}</p>}
      <p className={styles.note}>{t("legend.method")}</p>
    </figure>
  );
}
