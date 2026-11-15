import { GeoCode, type GeoLevel, type Indicator, type Unit } from "@viviendaencrisis/shared";

/** A search param as Next.js passes it: missing, single or repeated. */
export type ParamValue = string | string[] | undefined;
export type SearchParams = Record<string, ParamValue>;

export const MAX_ZONES = 5;

/** First value of a (possibly repeated) search param. */
const first = (v: ParamValue): string | undefined => (Array.isArray(v) ? v[0] : v);

/** Zone codes from `?zone=ES&zone=CA13` or `?zone=ES,CA13`: validated, de-duplicated, capped. */
export function parseZones(v: ParamValue, fallback: string[], max = MAX_ZONES): string[] {
  const values = typeof v === "string" ? [v] : (v ?? []);
  const raw = values.flatMap((s) => s.split(",")).map((s) => s.trim());
  const valid = [...new Set(raw.filter((s) => GeoCode.safeParse(s).success))].slice(0, max);
  return valid.length > 0 ? valid : fallback;
}

export function parseEnum<T extends string>(v: ParamValue, allowed: readonly T[], fallback: T): T {
  const s = first(v);
  return s && (allowed as readonly string[]).includes(s) ? (s as T) : fallback;
}

/** Integer year clamped to [min, max]; falls back when missing or invalid. */
export function parseYear(v: ParamValue, min: number, max: number, fallback: number): number {
  const n = Number(first(v));
  if (!Number.isInteger(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

/** Chart "measures" a user can pick: an indicator plus the unit it is shown in. */
export const MEASURES = [
  "sale_eur_m2",
  "rent_eur_month",
  "rent_eur_m2",
  "hpi_index",
  "household_income_eur_year",
] as const;
export type Measure = (typeof MEASURES)[number];

export const MEASURE_DEFS: Record<Measure, { indicator: Indicator; unit: Unit }> = {
  sale_eur_m2: { indicator: "sale", unit: "eur_m2" },
  rent_eur_month: { indicator: "rent", unit: "eur_month" },
  rent_eur_m2: { indicator: "rent", unit: "eur_m2" },
  hpi_index: { indicator: "hpi", unit: "index" },
  household_income_eur_year: { indicator: "household_income", unit: "eur_year" },
};

export const AFFORDABILITY_LEVELS = ["region", "province"] as const satisfies readonly GeoLevel[];
export const RANKING_LEVELS = [
  "region",
  "province",
  "municipality",
] as const satisfies readonly GeoLevel[];

/** Builds `path?query` dropping empty values; arrays become repeated keys. */
export function buildHref(
  path: string,
  query: Record<string, string | number | readonly string[] | undefined | null>,
): string {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) {
    if (v == null || v === "") continue;
    if (typeof v === "string" || typeof v === "number") p.set(k, String(v));
    else for (const item of v) p.append(k, item);
  }
  const s = p.toString();
  return s ? `${path}?${s}` : path;
}
