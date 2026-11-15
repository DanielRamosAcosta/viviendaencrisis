import type { SeriesPoint } from "@viviendaencrisis/shared";

/** Latest point of a series and its change vs the same period one year earlier (null when not available). */
export function latestWithYoy(
  points: readonly SeriesPoint[],
): { last: SeriesPoint; yoyPct: number | null } | null {
  if (points.length === 0) return null;
  const last = points.reduce((a, b) => (b.year * 10 + b.period > a.year * 10 + a.period ? b : a));
  const prev = points.find((p) => p.year === last.year - 1 && p.period === last.period);
  const yoyPct = prev && prev.value !== 0 ? ((last.value - prev.value) / prev.value) * 100 : null;
  return { last, yoyPct };
}
