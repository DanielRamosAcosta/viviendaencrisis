import { GeoCode, type GeoLevel } from "@viviendaencrisis/shared";
import {
  createLoader,
  createParser,
  createSerializer,
  parseAsInteger,
  parseAsNativeArrayOf,
  parseAsString,
  parseAsStringLiteral,
} from "nuqs/server";
import {
  AFFORDABILITY_LEVELS,
  MAX_ZONES,
  MEASURES,
  RANKING_LEVELS,
  type Measure,
} from "./charts/params";
import { MAP_LEVELS, MAP_METRICS } from "./maps/indicators";

/**
 * Every view keeps its configuration in the query string, so a configured chart or map can be shared as a
 * link. Each view declares its params once here (nuqs parsers): the page reads them with the loader, client
 * components with useQueryStates, and cross-links (lib/links.ts) write them with the serializer, so a link
 * can only use params its target parses. Invalid values parse as null and fall back to the default.
 */

// ---------- value parsers ----------

/** Zone code (ES, CA13, 08, 28079); anything else is dropped. */
const parseAsGeoCode = createParser({
  parse: (v) => (GeoCode.safeParse(v).success ? v : null),
  serialize: String,
});
const parseAsProvince = createParser({
  parse: (v) => (/^\d{2}$/.test(v) ? v : null),
  serialize: String,
});
const parseAsMunicipality = createParser({
  parse: (v) => (/^\d{5}$/.test(v) ? v : null),
  serialize: String,
});
/** Repeated key: `?zone=ES&zone=CA13`. */
const zones = parseAsNativeArrayOf(parseAsGeoCode);

/** De-duplicated and capped zone list, or the fallback when none is valid. */
export function pickZones(codes: readonly string[], fallback: string[], max = MAX_ZONES) {
  const valid = [...new Set(codes)].slice(0, max);
  return valid.length > 0 ? valid : fallback;
}

/** Year clamped to the published range; falls back when missing. */
export const clampYear = (v: number | null, min: number, max: number, fallback: number) =>
  v == null ? fallback : Math.min(max, Math.max(min, v));

// ---------- per view ----------

export const EVOLUTION_MEASURES = [
  "sale_eur_m2",
  "rent_eur_m2",
  "rent_eur_month",
  "hpi_index",
] as const satisfies readonly Measure[];
const evolutionParams = {
  zone: zones,
  measure: parseAsStringLiteral(EVOLUTION_MEASURES).withDefault("sale_eur_m2"),
  from: parseAsInteger,
  to: parseAsInteger,
};

export const COMPARE_MEASURES = [
  "sale_eur_m2",
  "rent_eur_m2",
  "hpi_index",
] as const satisfies readonly Measure[];
const compareParams = {
  zone: zones,
  measure: parseAsStringLiteral(COMPARE_MEASURES).withDefault("sale_eur_m2"),
  base: parseAsInteger,
};

const RANKING_SORTS = ["value", "name", "yoy"] as const;
const SORT_DIRS = ["desc", "asc"] as const;
const rankingParams = {
  level: parseAsStringLiteral(RANKING_LEVELS).withDefault("province"),
  // no default: it depends on which measures the level publishes
  measure: parseAsStringLiteral(MEASURES),
  parent: parseAsProvince,
  sort: parseAsStringLiteral(RANKING_SORTS).withDefault("value"),
  // no default: names read best A→Z, numbers highest first
  dir: parseAsStringLiteral(SORT_DIRS),
};

export const AFFORDABILITY_METRICS = ["rent", "sale"] as const;
export const AFFORDABILITY_INDICES = ["rent_income", "all"] as const;
const affordabilityParams = {
  level: parseAsStringLiteral(AFFORDABILITY_LEVELS).withDefault("region"),
  metric: parseAsStringLiteral(AFFORDABILITY_METRICS).withDefault("rent"),
  indices: parseAsStringLiteral(AFFORDABILITY_INDICES).withDefault("rent_income"),
  zone: zones,
};

export const mapParams = {
  // no default: until the user (or the URL) picks one, the metric follows the level
  metric: parseAsStringLiteral(MAP_METRICS.map((m) => m.id)),
  level: parseAsStringLiteral(MAP_LEVELS).withDefault("province"),
  parent: parseAsProvince,
  zone: parseAsGeoCode,
};

export const explorerParams = { code: parseAsMunicipality };

const EXPORT_LEVELS = [
  "country",
  "region",
  "province",
  "municipality",
] as const satisfies readonly GeoLevel[];
export const downloadParams = {
  indicator: parseAsString,
  unit: parseAsString,
  level: parseAsStringLiteral(EXPORT_LEVELS).withDefault("region"),
  zone: zones,
  from: parseAsInteger,
  to: parseAsInteger,
};

// ---------- readers (server) and writers (links) ----------

export const loadEvolutionParams = createLoader(evolutionParams);
export const loadCompareParams = createLoader(compareParams);
export const loadRankingParams = createLoader(rankingParams);
export const loadAffordabilityParams = createLoader(affordabilityParams);

export const serializeEvolution = createSerializer(evolutionParams);
export const serializeCompare = createSerializer(compareParams);
export const serializeRanking = createSerializer(rankingParams);
export const serializeMap = createSerializer(mapParams);
export const serializeExplorer = createSerializer(explorerParams);
export const serializeDownload = createSerializer(downloadParams);
