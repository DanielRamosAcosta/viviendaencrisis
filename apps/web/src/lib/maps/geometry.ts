import type { Feature, FeatureCollection, Geometry } from "geojson";
import { feature } from "topojson-client";
import type { SnapshotItem } from "@viviendaencrisis/shared";

/** TopoJSON topology (type re-exported from topojson-client to avoid a direct dependency on its spec types). */
export type Topology = Parameters<typeof feature>[0];
type TopoObject = Parameters<typeof feature>[1];

export type MapLevel = "region" | "province" | "municipality";

export interface ZoneProps {
  code: string;
  name: string;
}
type ZoneFeature = Feature<Geometry, ZoneProps>;
export type ZoneCollection = FeatureCollection<Geometry, ZoneProps>;

export const OBJECT_NAME: Record<MapLevel, string> = {
  region: "regions",
  province: "provinces",
  municipality: "municipalities",
};

/** Static geometry URLs (copied from data/processed/geometries by scripts/copy-geo.mjs). */
export const geoUrl = (level: MapLevel, province?: string | null): string =>
  province && level === "municipality"
    ? `/geo/municipalities/${province}.topojson`
    : `/geo/${OBJECT_NAME[level]}.topojson`;

/**
 * Converts a TopoJSON topology into GeoJSON features with `{code, name}` properties.
 * Falls back to the first object when the expected name is absent (legacy ETL object names).
 */
export function topoToFeatures(topology: Topology, objectName: string): ZoneCollection {
  const object = (topology.objects[objectName] ?? Object.values(topology.objects)[0]) as
    | TopoObject
    | undefined;
  if (!object) return { type: "FeatureCollection", features: [] };
  const fc = feature(topology, object) as ZoneCollection | ZoneFeature;
  const features = "features" in fc ? fc.features : [fc];
  return {
    type: "FeatureCollection",
    features: features
      // TopoJSON input is untrusted at runtime: drop features without geometry or code
      .filter((f) => (f.geometry as Geometry | null) !== null && Boolean(f.properties.code))
      .map((f) => ({
        ...f,
        properties: { code: f.properties.code, name: f.properties.name },
      })),
  };
}

/** Province code (2 digits) of a municipality (5 digits) or province code. */
export const provinceOf = (code: string): string | null =>
  /^\d{2}(\d{3})?$/.test(code) ? code.slice(0, 2) : null;

/** Canary Islands: region CA05, provinces 35 (Las Palmas) and 38 (Santa Cruz de Tenerife) and their municipalities. */
export const isCanary = (code: string): boolean =>
  code === "CA05" || provinceOf(code) === "35" || provinceOf(code) === "38";

/** Keeps the municipalities of one province (fallback when the detailed per-province file is unavailable). */
export const filterByProvince = (fc: ZoneCollection, province: string): ZoneCollection => ({
  type: "FeatureCollection",
  features: fc.features.filter((f) => provinceOf(f.properties.code) === province),
});

/** Splits features into the Peninsula/Balearics/Ceuta/Melilla set and the Canary Islands inset set. */
export function splitCanary(fc: ZoneCollection): { main: ZoneCollection; canary: ZoneCollection } {
  const main: ZoneFeature[] = [];
  const canary: ZoneFeature[] = [];
  for (const f of fc.features) (isCanary(f.properties.code) ? canary : main).push(f);
  return {
    main: { type: "FeatureCollection", features: main },
    canary: { type: "FeatureCollection", features: canary },
  };
}

/** A zone row: geometry name joined with its snapshot value (null when there is no data). */
export interface ZoneDatum {
  code: string;
  name: string;
  value: number | null;
  yoyPct: number | null;
}

/** Joins features with snapshot items by territorial code. Every feature yields a row, with or without data. */
export function joinSnapshot(fc: ZoneCollection, items: readonly SnapshotItem[]): ZoneDatum[] {
  const byCode = new Map(items.map((i) => [i.geoCode, i]));
  return fc.features.map((f) => {
    const item = byCode.get(f.properties.code);
    return {
      code: f.properties.code,
      name: item?.name ?? f.properties.name,
      value: item?.value ?? null,
      yoyPct: item?.yoyPct ?? null,
    };
  });
}
