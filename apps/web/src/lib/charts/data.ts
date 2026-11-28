import { cacheLife, cacheTag } from "next/cache";
import {
  AffordabilityItem,
  AffordabilitySeries,
  API_ROUTES,
  GeoZone,
  PricesMeta,
  Series,
  Snapshot,
  type GeoLevel,
  type Indicator,
  type Unit,
} from "@viviendaencrisis/shared";
import { api, ApiRequestError } from "@/lib/api";

/*
 * Server-side data access for the price pages. Open data is reloaded at most daily by the ETL,
 * so every read is cached for days ("days": stale after 1 d, expires after 1 w) and shared across
 * requests (keyed by its arguments). Reads made at build time are baked into the static pages, so a
 * cold container serves them without calling the API; every deploy rebuilds them with fresh data.
 */

export async function getMeta(): Promise<PricesMeta> {
  "use cache";
  cacheLife("days");
  cacheTag("prices");
  return api(API_ROUTES.pricesMeta, PricesMeta);
}

/** Country, regions and provinces: the zones offered without searching (~72 items). */
export async function getPickerZones(): Promise<GeoZone[]> {
  "use cache";
  cacheLife("days");
  cacheTag("geo");
  const levels: GeoLevel[] = ["country", "region", "province"];
  const lists = await Promise.all(
    levels.map((level) => api(API_ROUTES.geo, GeoZone.array(), { query: { level } })),
  );
  return lists.flat();
}

export async function getZone(code: string): Promise<GeoZone | null> {
  "use cache";
  cacheLife("days");
  cacheTag("geo");
  try {
    return await api(`${API_ROUTES.geo}/${encodeURIComponent(code)}`, GeoZone);
  } catch (e) {
    if (e instanceof ApiRequestError && e.status === 404) return null;
    throw e;
  }
}

export async function searchZones(q: string, level?: GeoLevel): Promise<GeoZone[]> {
  "use cache";
  cacheLife("days");
  cacheTag("geo");
  return api(API_ROUTES.geo, GeoZone.array(), { query: { q, level } });
}

export async function getSeries(
  geo: string[],
  indicator: Indicator,
  unit?: Unit,
): Promise<Series[]> {
  "use cache";
  cacheLife("days");
  cacheTag("prices");
  if (geo.length === 0) return [];
  return api(API_ROUTES.pricesSeries, Series.array(), { query: { geo, indicator, unit } });
}

export async function getSnapshot(
  level: GeoLevel,
  indicator: Indicator,
  unit: Unit,
  parent?: string,
): Promise<Snapshot> {
  "use cache";
  cacheLife("days");
  cacheTag("prices");
  return api(API_ROUTES.pricesSnapshot, Snapshot, { query: { level, indicator, unit, parent } });
}

export async function getAffordability(
  level: GeoLevel,
  year?: number,
): Promise<AffordabilityItem[]> {
  "use cache";
  cacheLife("days");
  cacheTag("prices");
  return api(API_ROUTES.pricesAffordability, AffordabilityItem.array(), { query: { level, year } });
}

/** Yearly rent, income and base-100 indices for up to five zones (country, regions, provinces). */
export async function getAffordabilitySeries(geo: string[]): Promise<AffordabilitySeries[]> {
  "use cache";
  cacheLife("days");
  cacheTag("prices");
  if (geo.length === 0) return [];
  return api(API_ROUTES.pricesAffordabilitySeries, AffordabilitySeries.array(), {
    query: { geo: geo.join(",") },
  });
}

/** Range of years with data for an indicator/unit, from /api/prices/meta. */
export function yearRange(
  meta: PricesMeta,
  indicator: Indicator,
  unit?: Unit,
): { min: number; max: number } | null {
  const entries = meta.indicators.filter(
    (m) => m.indicator === indicator && (!unit || m.unit === unit),
  );
  if (entries.length === 0) return null;
  return {
    min: Math.min(...entries.map((e) => e.minYear)),
    max: Math.max(...entries.map((e) => e.maxYear)),
  };
}

/** Levels with data for an indicator/unit. */
export function levelsFor(meta: PricesMeta, indicator: Indicator, unit?: Unit): GeoLevel[] {
  const set = new Set(
    meta.indicators
      .filter((m) => m.indicator === indicator && (!unit || m.unit === unit))
      .flatMap((m) => m.levels),
  );
  return [...set];
}
