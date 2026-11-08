import { useTranslations } from "next-intl";
import type { CSSProperties } from "react";
import styles from "./Skeleton.module.css";

export interface SkeletonProps {
  /** CSS width/height (e.g. "100%", "12rem"). */
  width?: CSSProperties["width"];
  height?: CSSProperties["height"];
  /** Number of stacked text lines instead of a single block. */
  lines?: number;
  /** Announce "Cargando…" to screen readers. Set on one skeleton per loading region. */
  announce?: boolean;
  className?: string;
}

/** Loading placeholder with a halftone shimmer (static under prefers-reduced-motion). */
export function Skeleton({
  width = "100%",
  height = "1rem",
  lines,
  announce = false,
  className,
}: SkeletonProps) {
  const t = useTranslations("ui");
  const cls = [styles.skeleton, className].filter(Boolean).join(" ");
  return (
    <div role={announce ? "status" : undefined} className={styles.root}>
      {announce ? <span className="visually-hidden">{t("loading")}</span> : null}
      {lines ? (
        <div aria-hidden="true" className={styles.lines} style={{ width }}>
          {Array.from({ length: lines }, (_, i) => (
            <span
              key={i}
              className={cls}
              style={{ height, width: i === lines - 1 ? "62%" : "100%" }}
            />
          ))}
        </div>
      ) : (
        <span aria-hidden="true" className={cls} style={{ width, height }} />
      )}
    </div>
  );
}
