import { buildHref, type Measure } from "@/lib/charts/params";

/**
 * Cross-links between views. Every view keeps its configuration in the query string (shareable URLs), so
 * links that jump between views build that same query here, in one place, instead of hand-written strings
 * that drift from what the target page parses.
 */

/** Measures each chart page offers (the page parses `measure` against these). */
export const EVOLUTION_MEASURES = [
  "sale_eur_m2",
  "rent_eur_m2",
  "rent_eur_month",
  "hpi_index",
] as const satisfies readonly Measure[];
export const COMPARE_MEASURES = [
  "sale_eur_m2",
  "rent_eur_m2",
  "hpi_index",
] as const satisfies readonly Measure[];

/** Spain: the national reference added when a view needs more than one zone. */
export const NATIONAL = "ES";

const pick = <T extends string>(allowed: readonly T[], m: string | undefined): T | undefined =>
  m && (allowed as readonly string[]).includes(m) ? (m as T) : undefined;

/** Closest compare measure: rent €/month has no compare chart, rent €/m² is its comparable twin. */
const compareMeasure = (m: string | undefined) =>
  pick(COMPARE_MEASURES, m === "rent_eur_month" ? "rent_eur_m2" : m);

/** Price evolution of the given zones; an unsupported measure falls back to the page default. */
export const evolutionHref = (zones: readonly string[], measure?: string) =>
  buildHref("/prices/evolution", { zone: zones, measure: pick(EVOLUTION_MEASURES, measure) });

/** Zone comparison; a single zone is compared against Spain. */
export const compareHref = (zones: readonly string[], measure?: string) =>
  buildHref("/prices/compare", {
    zone: zones.length === 1 && zones[0] !== NATIONAL ? [...zones, NATIONAL] : zones,
    measure: compareMeasure(measure),
  });

/** Territorial level of a zone code: ES, CA13 (region), 08 (province), 28079 (municipality). */
export function levelOf(zone: string) {
  if (/^\d{5}$/.test(zone)) return "municipality";
  if (/^\d{2}$/.test(zone)) return "province";
  if (zone.startsWith("CA")) return "region";
  return "country";
}

/** Map focused on a zone: municipalities open their province. */
export function mapHref(zone: string, metric?: string) {
  const level = levelOf(zone);
  if (level === "country") return buildHref("/prices/map", { metric });
  const parent = level === "municipality" ? zone.slice(0, 2) : undefined;
  return buildHref("/prices/map", { metric, level, parent, zone });
}

/** Municipality card in the data explorer. */
export const explorerHref = (code: string) => buildHref("/data/explorer", { code });

/** Data download with the zones (and optionally the indicator) already selected. */
export const downloadHref = (zones: readonly string[], indicator?: string, unit?: string) =>
  buildHref("/data/download", { indicator, unit, level: levelOf(zones[0] ?? ""), zone: zones });
