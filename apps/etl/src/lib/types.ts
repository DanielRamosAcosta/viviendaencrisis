import type { MultiPolygon, Polygon } from "geojson";
import type { GeoZone, PriceObservation } from "@viviendaencrisis/shared";

export { PriceObservation } from "@viviendaencrisis/shared";
export type { Indicator, Unit, DataSource as Source } from "@viviendaencrisis/shared";

/** One `price_series` document (mirrors the shared Zod schema). */
export type PriceSeries = PriceObservation;

/** geodata.json entries: the shared GeoZone (no geometry, kept small). */
export type GeoDataLite = GeoZone;

/** Full `geodata` document as stored in MongoDB. */
export interface GeoData extends GeoZone {
  geometry: Polygon | MultiPolygon | null;
}

export function seriesKey(s: PriceSeries): string {
  return [s.geoCode, s.indicator, s.unit, s.periodicity, s.year, s.period, s.source].join("|");
}
