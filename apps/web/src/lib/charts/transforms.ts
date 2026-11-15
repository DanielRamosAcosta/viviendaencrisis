import type { Series, SeriesPoint } from "@viviendaencrisis/shared";

/** One row of a multi-series chart: the period label plus one value per zone code. */
export type ChartRow = { label: string; year: number; period: number } & Record<
  string,
  number | string | null
>;

const periodKey = (p: Pick<SeriesPoint, "year" | "period">) => p.year * 10 + p.period;
const round = (v: number, decimals = 2) => Math.round(v * 10 ** decimals) / 10 ** decimals;

/** Keeps only the points inside [from, to] (inclusive, by year). */
export function filterRange(series: Series[], from?: number, to?: number): Series[] {
  return series.map((s) => ({
    ...s,
    points: s.points.filter(
      (p) => (from == null || p.year >= from) && (to == null || p.year <= to),
    ),
  }));
}

/** Merges several series into chart rows keyed by period, sorted chronologically. Missing values are null. */
export function toChartRows(series: Series[]): ChartRow[] {
  const rows = new Map<number, ChartRow>();
  for (const s of series) {
    for (const p of s.points) {
      const key = periodKey(p);
      let row = rows.get(key);
      if (!row) {
        row = { label: p.label, year: p.year, period: p.period } as ChartRow;
        for (const other of series) row[other.geoCode] = null;
        rows.set(key, row);
      }
      row[s.geoCode] = p.value;
    }
  }
  return [...rows.entries()].sort(([a], [b]) => a - b).map(([, row]) => row);
}

/**
 * Rebases a series to 100 at `baseYear` (mean of that year's points, so quarterly and annual
 * series are comparable). Points before the base year are dropped; no base → no points.
 */
export function rebase(series: Series, baseYear: number): Series {
  const basePoints = series.points.filter((p) => p.year === baseYear);
  if (basePoints.length === 0) return { ...series, points: [] };
  const base = basePoints.reduce((sum, p) => sum + p.value, 0) / basePoints.length;
  if (base === 0) return { ...series, points: [] };
  return {
    ...series,
    points: series.points
      .filter((p) => p.year >= baseYear)
      .map((p) => ({ ...p, value: round((p.value / base) * 100, 1) })),
  };
}

export function latestPoint(series: Series): SeriesPoint | null {
  let latest: SeriesPoint | null = null;
  for (const p of series.points) if (!latest || periodKey(p) > periodKey(latest)) latest = p;
  return latest;
}

export interface YearOverYear {
  latest: SeriesPoint | null;
  previous: SeriesPoint | null;
  /** % change vs the same period of the previous year */
  pct: number | null;
}

/** Year-over-year change of the latest point (same quarter last year for quarterly series). */
export function yearOverYear(series: Series): YearOverYear {
  const latest = latestPoint(series);
  if (!latest) return { latest: null, previous: null, pct: null };
  const previous =
    series.points.find((p) => p.year === latest.year - 1 && p.period === latest.period) ?? null;
  const pct =
    previous && previous.value !== 0 ? round((latest.value / previous.value - 1) * 100, 1) : null;
  return { latest, previous, pct };
}

export interface Trend {
  first: SeriesPoint;
  last: SeriesPoint;
  changePct: number | null;
}

/** First vs last visible point, used for chart aria-label summaries. */
export function trend(series: Series): Trend | null {
  if (series.points.length === 0) return null;
  const sorted = [...series.points].sort((a, b) => periodKey(a) - periodKey(b));
  const first = sorted[0];
  const last = sorted[sorted.length - 1];
  const changePct = first.value !== 0 ? round((last.value / first.value - 1) * 100, 1) : null;
  return { first, last, changePct };
}

/** Years in which every series has at least one point (candidates for a base-100 year). */
export function commonYears(series: Series[]): number[] {
  const withData = series.filter((s) => s.points.length > 0);
  if (withData.length === 0) return [];
  const sets = withData.map((s) => new Set(s.points.map((p) => p.year)));
  return [...sets[0]].filter((y) => sets.every((set) => set.has(y))).sort((a, b) => a - b);
}

export type SortDir = "asc" | "desc";

/** Sorts a copy by a numeric or string field; nulls always go last. Names compare with Spanish collation. */
export function sortBy<T>(
  items: readonly T[],
  get: (item: T) => number | string | null,
  dir: SortDir,
): T[] {
  const collator = new Intl.Collator("es", { sensitivity: "base" });
  const sign = dir === "asc" ? 1 : -1;
  return [...items].sort((a, b) => {
    const va = get(a);
    const vb = get(b);
    if (va == null && vb == null) return 0;
    if (va == null) return 1;
    if (vb == null) return -1;
    if (typeof va === "string" || typeof vb === "string")
      return sign * collator.compare(String(va), String(vb));
    return sign * (va - vb);
  });
}

export interface Stats {
  min: number;
  max: number;
  median: number;
  count: number;
}

export function stats(values: readonly (number | null)[]): Stats | null {
  const v = values.filter((x): x is number => x != null).sort((a, b) => a - b);
  if (v.length === 0) return null;
  const mid = Math.floor(v.length / 2);
  const median = v.length % 2 ? v[mid] : (v[mid - 1] + v[mid]) / 2;
  return { min: v[0], max: v[v.length - 1], median: round(median, 1), count: v.length };
}
