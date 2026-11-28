import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { formatPct } from "@/lib/format";
import styles from "./StatCard.module.css";

export type TrendDirection = "up" | "down" | "flat";

export interface StatCardProps {
  /** Pre-formatted figure, e.g. "2.091 €/m²", or a `<CountUp>`. Rendered huge. */
  value: ReactNode;
  /** What the figure measures. Keep it short; it is the accessible name of the figure. */
  label: string;
  /** Change in % (positive = up). `null` hides the trend. */
  trendPct?: number | null;
  /** Text after the trend, e.g. "vs. mismo trimestre de 2024". */
  trendContext?: string;
  /**
   * Whether "up" is bad news (prices) or good news (income). Drives colour only;
   * direction is always spelled out in text so meaning never depends on colour.
   */
  upIsBad?: boolean;
  /** Footnote: period and source. */
  footnote?: ReactNode;
  tone?: "paper" | "ink";
  className?: string;
}

export const trendDirection = (pct: number | null | undefined): TrendDirection | null =>
  pct == null ? null : Math.abs(pct) < 0.05 ? "flat" : pct > 0 ? "up" : "down";

/** Big-number statistic block: figure, label, optional trend and footnote. Server-friendly. */
export function StatCard({
  value,
  label,
  trendPct,
  trendContext,
  upIsBad = true,
  footnote,
  tone = "paper",
  className,
}: StatCardProps) {
  const t = useTranslations("ui");
  const dir = trendDirection(trendPct);
  const alarming = dir !== null && dir !== "flat" && (dir === "up") === upIsBad;
  // Plain words or a date are longer than a figure; render them a size down.
  const isText = typeof value === "string" && (!/\d/.test(value) || value.length > 12);
  const dirLabel = dir === "up" ? t("trendUp") : dir === "down" ? t("trendDown") : t("trendFlat");

  return (
    <div className={[styles.stat, styles[tone], className].filter(Boolean).join(" ")}>
      <p className={styles.label}>{label}</p>
      <p className={isText ? `${styles.value} ${styles.valueText}` : styles.value}>{value}</p>
      {dir !== null ? (
        <p className={`${styles.trend} ${alarming ? styles.alarming : ""}`}>
          <svg
            className={styles[dir]}
            viewBox="0 0 16 16"
            width="16"
            height="16"
            aria-hidden="true"
            focusable="false"
          >
            {dir === "flat" ? (
              <path d="M2 8h12" stroke="currentColor" strokeWidth="2.5" />
            ) : (
              <path d="M8 2 15 14H1z" fill="currentColor" />
            )}
          </svg>
          <span className="visually-hidden">{dirLabel}: </span>
          <strong>{formatPct(trendPct)}</strong>
          {trendContext ? <span className={styles.context}> {trendContext}</span> : null}
        </p>
      ) : null}
      {footnote ? <p className={styles.footnote}>{footnote}</p> : null}
    </div>
  );
}
