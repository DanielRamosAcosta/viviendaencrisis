import type { TensionItem, TensionStatus } from "@viviendaencrisis/shared";
import type { ZoneCollection } from "./geometry";

/** Legend/map order: most to least severe, then missing data. */
export const TENSION_STATUSES: TensionStatus[] = ["both", "price", "effort", "none", "no_data"];

/** Fill per status, as CSS custom properties (tension tokens are declared on the map explorer root). */
export const TENSION_FILL: Record<TensionStatus, string> = {
  both: "--scale-4",
  price: "--scale-3",
  effort: "--tension-effort",
  none: "--scale-0",
  no_data: "--no-data",
};

/** A zone of the tension layer: geometry name joined with its tension item (null when not returned). */
export interface TensionRow {
  code: string;
  name: string;
  item: TensionItem | null;
}

export const statusOf = (row: TensionRow): TensionStatus => row.item?.status ?? "no_data";

/** Joins features with tension items by code; every feature yields a row. */
export function joinTension(fc: ZoneCollection, items: readonly TensionItem[]): TensionRow[] {
  const byCode = new Map(items.map((i) => [i.geoCode, i]));
  return fc.features.map((f) => {
    const item = byCode.get(f.properties.code) ?? null;
    return { code: f.properties.code, name: item?.name ?? f.properties.name, item };
  });
}

/** Zones per status, for the legend counts. */
export function countByStatus(rows: readonly TensionRow[]): Record<TensionStatus, number> {
  const counts: Record<TensionStatus, number> = {
    both: 0,
    price: 0,
    effort: 0,
    none: 0,
    no_data: 0,
  };
  for (const r of rows) counts[statusOf(r)]++;
  return counts;
}

/** Sorts by severity (status order), then by excess over CPI (desc), then by name. */
export function sortTension(rows: readonly TensionRow[]): TensionRow[] {
  const rank = (r: TensionRow) => TENSION_STATUSES.indexOf(statusOf(r));
  return [...rows].sort(
    (a, b) =>
      rank(a) - rank(b) ||
      (b.item?.excessPp ?? -Infinity) - (a.item?.excessPp ?? -Infinity) ||
      a.name.localeCompare(b.name, "es"),
  );
}
