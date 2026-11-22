import type { AffordabilityPoint, AffordabilitySeries } from "@viviendaencrisis/shared";
import type { ChartRow } from "./transforms";

/** Index lines of the "rent vs income" chart; keys of the chart rows. */
export type IndexKey = "rent" | "income" | "sale";

const INDEX_FIELD: Record<IndexKey, "rentIndex" | "incomeIndex" | "saleIndex"> = {
  rent: "rentIndex",
  income: "incomeIndex",
  sale: "saleIndex",
};

/** Below this many points the two lines are considered to have grown at the same pace. */
const EVEN_THRESHOLD = 0.5;

const round1 = (v: number) => Math.round(v * 10) / 10;
const byYear = (a: AffordabilityPoint, b: AffordabilityPoint) => a.year - b.year;

const indexValue = (p: AffordabilityPoint, key: IndexKey) => p[INDEX_FIELD[key]];

export interface IndexGap {
  baseYear: number;
  /** Latest year with both the rent and the income index. */
  year: number;
  rentIndex: number;
  incomeIndex: number;
  /** rentIndex − incomeIndex, in index points (positive: rent grew faster than income). */
  gapPts: number;
  /** Which line grew more; `even` when the gap is negligible. */
  leader: "rent" | "income" | "even";
}

/** How much more rent grew than household income since the base year, at the latest common year. */
export function indexGap(series: AffordabilitySeries): IndexGap | null {
  const { baseYear } = series;
  if (baseYear == null) return null;
  const last = series.points
    .filter((p) => p.year > baseYear && p.rentIndex != null && p.incomeIndex != null)
    .sort(byYear)
    .at(-1);
  if (last?.rentIndex == null || last.incomeIndex == null) return null;
  const gapPts = round1(last.rentIndex - last.incomeIndex);
  let leader: IndexGap["leader"] = "even";
  if (gapPts >= EVEN_THRESHOLD) leader = "rent";
  else if (gapPts <= -EVEN_THRESHOLD) leader = "income";
  return {
    baseYear,
    year: last.year,
    rentIndex: last.rentIndex,
    incomeIndex: last.incomeIndex,
    gapPts,
    leader,
  };
}

/** A zone can be compared only when it has a rent index (SERPAVI publishes no national rent). */
export const hasRentIndex = (series: AffordabilitySeries) =>
  series.baseYear != null && series.points.some((p) => p.rentIndex != null);

const yearRow = (year: number) => ({ label: String(year), year, period: 0 }) as ChartRow;

/** Points from the base year on, chronological (earlier sale-only years say nothing about the gap). */
export const pointsFromBase = (series: AffordabilitySeries): AffordabilityPoint[] => {
  const { baseYear } = series;
  return baseYear == null ? [] : series.points.filter((p) => p.year >= baseYear).sort(byYear);
};

/** Rows for one zone's index chart (one column per index key), from the base year, chronological. */
export function indexRows(series: AffordabilitySeries, keys: readonly IndexKey[]): ChartRow[] {
  return pointsFromBase(series)
    .filter((p) => keys.some((k) => indexValue(p, k) != null))
    .map((p) => {
      const row = yearRow(p.year);
      for (const k of keys) row[k] = indexValue(p, k);
      return row;
    });
}

/** Rows for the effort chart: one column per zone code with its rent effort (%), chronological. */
export function effortRows(series: AffordabilitySeries[]): ChartRow[] {
  const rows = new Map<number, ChartRow>();
  for (const s of series) {
    for (const p of s.points) {
      if (p.rentEffortPct == null) continue;
      let row = rows.get(p.year);
      if (!row) {
        row = yearRow(p.year);
        for (const other of series) row[other.geoCode] = null;
        rows.set(p.year, row);
      }
      row[s.geoCode] = p.rentEffortPct;
    }
  }
  return [...rows.values()].sort((a, b) => a.year - b.year);
}
