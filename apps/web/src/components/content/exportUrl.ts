import type { GeoLevel } from "@viviendaencrisis/shared";

/** Indicator + unit combinations that can be exported, with the territorial levels each one has. */
export const EXPORT_INDICATORS = {
  "sale:eur_m2": ["country", "region", "province", "municipality"],
  "rent:eur_m2": ["region", "province", "municipality"],
  "rent:eur_month": ["region", "province", "municipality"],
  "hpi:index": ["country", "region"],
  "household_income:eur_year": ["country", "region", "province"],
} as const satisfies Record<string, readonly GeoLevel[]>;

export type ExportIndicator = keyof typeof EXPORT_INDICATORS;
export const MAX_ZONES = 10;

export interface ExportParams {
  indicator: ExportIndicator;
  geo: string[];
  from?: number | null;
  to?: number | null;
}

/** Absolute URL of GET /api/prices/export.csv for the given selection (contract: SeriesQuery). */
export function buildExportUrl(base: string, { indicator, geo, from, to }: ExportParams): string {
  const [ind, unit] = indicator.split(":");
  const q = new URLSearchParams({ geo: geo.slice(0, MAX_ZONES).join(","), indicator: ind, unit });
  if (from) q.set("from", String(from));
  if (to) q.set("to", String(to));
  return `${base.replace(/\/$/, "")}/api/prices/export.csv?${q.toString()}`;
}
