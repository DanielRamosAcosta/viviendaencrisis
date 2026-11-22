import { API_ROUTES, GeoZone, Series, Snapshot, Tension } from "@viviendaencrisis/shared";
import { api } from "@/lib/api";
import {
  filterByProvince,
  geoUrl,
  OBJECT_NAME,
  topoToFeatures,
  type MapLevel,
  type Topology,
  type ZoneCollection,
} from "./geometry";
import type { MapMetric } from "./indicators";

const featureCache = new Map<string, Promise<ZoneCollection>>();

async function fetchTopology(url: string): Promise<Topology> {
  // Static files under /geo are immutable per deploy: let the browser HTTP cache serve repeats.
  const res = await fetch(url, { cache: "force-cache" });
  if (!res.ok) throw new Error(`geometry ${url}: ${res.status}`);
  return (await res.json()) as Topology;
}

/**
 * GeoJSON features of a level, memoised per URL for the session. With `province`, loads the detailed
 * per-province municipalities file and falls back to filtering the national (simplified) file.
 */
export function loadFeatures(level: MapLevel, province?: string | null): Promise<ZoneCollection> {
  const url = geoUrl(level, province);
  let cached = featureCache.get(url);
  if (!cached) {
    cached = fetchTopology(url)
      .then((t) => topoToFeatures(t, OBJECT_NAME[level]))
      .catch(async (err: unknown) => {
        if (!province) throw err;
        return filterByProvince(await loadFeatures("municipality"), province);
      });
    cached.catch(() => featureCache.delete(url));
    featureCache.set(url, cached);
  }
  return cached;
}

export const fetchSnapshot = (
  metric: MapMetric,
  level: MapLevel,
  parent?: string | null,
  signal?: AbortSignal,
) =>
  api(API_ROUTES.pricesSnapshot, Snapshot, {
    query: { level, indicator: metric.indicator, unit: metric.unit, parent },
    signal,
  });

/** Ley 12/2023 approximation per zone (rent growth vs CPI over 5 years, rent effort). */
export const fetchTension = (level: MapLevel, parent?: string | null, signal?: AbortSignal) =>
  api(API_ROUTES.pricesTension, Tension, { query: { level, parent }, signal });

export const fetchSeries = (
  code: string,
  metric: Pick<MapMetric, "indicator" | "unit">,
  signal?: AbortSignal,
) =>
  api(API_ROUTES.pricesSeries, Series.array(), {
    query: { geo: code, indicator: metric.indicator, unit: metric.unit },
    signal,
  }).then((list) => list[0] ?? null);

export const searchZones = (q: string, signal?: AbortSignal) =>
  api(API_ROUTES.geo, GeoZone.array(), { query: { level: "municipality", q }, signal });

export const fetchZone = (code: string, signal?: AbortSignal) =>
  api(`${API_ROUTES.geo}/${encodeURIComponent(code)}`, GeoZone, { signal });

export const locateZone = (lat: number, lng: number, signal?: AbortSignal) =>
  api(API_ROUTES.geoLocate, GeoZone, { query: { lat, lng, level: "municipality" }, signal });
