import {
  COMPARE_MEASURES,
  EVOLUTION_MEASURES,
  serializeCompare,
  serializeDownload,
  serializeEvolution,
  serializeExplorer,
  serializeMap,
} from "./search-params";
import { MAP_METRICS } from "./maps/indicators";

/**
 * Cross-links between views, written with each target's own serializer (lib/search-params.ts): a link can
 * only carry params its target parses. Values the target does not accept are left out (its default wins).
 */

/** Spain: the national reference added when a view needs more than one zone. */
const NATIONAL = "ES";

const pick = <T extends string>(allowed: readonly T[], m: string | undefined): T | null =>
  m && (allowed as readonly string[]).includes(m) ? (m as T) : null;

/** Territorial level of a zone code: ES, CA13 (region), 08 (province), 28079 (municipality). */
function levelOf(zone: string) {
  if (/^\d{5}$/.test(zone)) return "municipality";
  if (/^\d{2}$/.test(zone)) return "province";
  if (zone.startsWith("CA")) return "region";
  return "country";
}

/** Price evolution of the given zones; an unsupported measure falls back to the page default. */
export const evolutionHref = (zones: readonly string[], measure?: string) =>
  serializeEvolution("/prices/evolution", {
    zone: [...zones],
    measure: pick(EVOLUTION_MEASURES, measure),
  });

/** Zone comparison; a single zone is compared against Spain, rent €/month (no compare chart) as €/m². */
export const compareHref = (zones: readonly string[], measure?: string) =>
  serializeCompare("/prices/compare", {
    zone: zones.length === 1 && zones[0] !== NATIONAL ? [...zones, NATIONAL] : [...zones],
    measure: pick(COMPARE_MEASURES, measure === "rent_eur_month" ? "rent_eur_m2" : measure),
  });

/** Map focused on a zone: municipalities open their province. */
export function mapHref(zone: string, metric?: string) {
  const level = levelOf(zone);
  const m = pick(
    MAP_METRICS.map((x) => x.id),
    metric,
  );
  if (level === "country") return serializeMap("/prices/map", { metric: m });
  return serializeMap("/prices/map", {
    metric: m,
    level,
    parent: level === "municipality" ? zone.slice(0, 2) : null,
    zone,
  });
}

/** Municipality card in the data explorer. */
export const explorerHref = (code: string) => serializeExplorer("/data/explorer", { code });

/** Data download with the zones (and optionally the indicator) already selected. */
export const downloadHref = (zones: readonly string[], indicator?: string, unit?: string) =>
  serializeDownload("/data/download", {
    indicator,
    unit,
    level: levelOf(zones[0] ?? ""),
    zone: [...zones],
  });
