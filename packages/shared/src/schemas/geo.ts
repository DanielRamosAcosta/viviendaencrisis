import { z } from "zod";

/**
 * Territorial codes:
 * - Spain: `ES`
 * - Region (comunidad autónoma): `CA` + 2-digit INE code (e.g. `CA13` Madrid)
 * - Province: 2-digit INE code (e.g. `28`)
 * - Municipality: 5-digit INE code (e.g. `28079`)
 */
export const GeoLevel = z.enum(["country", "region", "province", "municipality"]);
export type GeoLevel = z.infer<typeof GeoLevel>;

export const GeoCode = z
  .string()
  .regex(/^(ES|CA\d{2}|\d{2}|\d{5})$/, "Invalid territorial code");
export type GeoCode = z.infer<typeof GeoCode>;

export const GeoProperties = z.object({
  population: z.number().optional(),
  populationYear: z.number().int().optional(),
  areaKm2: z.number().optional(),
});

/** Zone as returned by the API (geometry is served separately as TopoJSON). */
export const GeoZone = z.object({
  code: GeoCode,
  level: GeoLevel,
  name: z.string(),
  parentCode: GeoCode.nullable(),
  properties: GeoProperties,
});
export type GeoZone = z.infer<typeof GeoZone>;

/** GET /api/geo?level=&parent= */
export const GeoListQuery = z.object({
  level: GeoLevel.optional(),
  parent: GeoCode.optional(),
  q: z.string().min(2).max(80).optional(),
});
export type GeoListQuery = z.infer<typeof GeoListQuery>;

/** GET /api/geo/locate?lat=&lng=&level= — $geoIntersects lookup */
export const GeoLocateQuery = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  level: GeoLevel.default("municipality"),
});
export type GeoLocateQuery = z.infer<typeof GeoLocateQuery>;
