import type { SeriesPoint } from "@viviendaencrisis/shared";
import styles from "./Sparkline.module.css";

interface SparklineProps {
  points: readonly SeriesPoint[];
  /** Accessible summary, e.g. "De 1.200 €/m² (2015) a 2.300 €/m² (2025-Q2)". */
  label: string;
  width?: number;
  height?: number;
}

/** Minimal inline-SVG trend line (red on cream), end point marked. Decorative detail; `label` carries the data. */
export function Sparkline({ points, label, width = 240, height = 56 }: SparklineProps) {
  if (points.length < 2) return null;
  const values = points.map((p) => p.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const pad = 4;
  const x = (i: number) => pad + (i * (width - 2 * pad)) / (points.length - 1);
  const y = (v: number) =>
    max === min ? height / 2 : pad + ((max - v) * (height - 2 * pad)) / (max - min);
  const d = points
    .map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`)
    .join("");
  const last = points.length - 1;
  return (
    <svg className={styles.spark} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label}>
      <line className={styles.base} x1={pad} x2={width - pad} y1={height - pad} y2={height - pad} />
      <path className={styles.line} d={d} />
      <circle className={styles.dot} cx={x(last)} cy={y(points[last].value)} r={3} />
    </svg>
  );
}
