import { z } from "zod";
import { GeoCode, GeoLevel } from "./geo";

export const Indicator = z.enum(["alquiler", "compraventa", "renta_hogar", "ipv"]);
export type Indicator = z.infer<typeof Indicator>;

export const Unit = z.enum(["eur_mes", "eur_m2", "eur_anio", "indice"]);
export type Unit = z.infer<typeof Unit>;

export const Periodicity = z.enum(["Q", "A"]);
export type Periodicity = z.infer<typeof Periodicity>;

export const DataSource = z.enum(["MIVAU", "INE", "Catastro"]);
export type DataSource = z.infer<typeof DataSource>;

/** One observation of the `price_series` collection. period = quarter 1-4 when Q, 0 when A. */
export const PriceObservation = z.object({
  geoCode: GeoCode,
  indicator: Indicator,
  unit: Unit,
  periodicity: Periodicity,
  year: z.number().int(),
  period: z.number().int().min(0).max(4),
  value: z.number(),
  source: DataSource,
  dataset: z.string(),
});
export type PriceObservation = z.infer<typeof PriceObservation>;

/** A time series for one zone (API response shape). */
export const SeriesPoint = z.object({
  year: z.number().int(),
  period: z.number().int(),
  /** ISO-like label: "2024-T3" for quarters, "2024" for annual */
  label: z.string(),
  value: z.number(),
});
export type SeriesPoint = z.infer<typeof SeriesPoint>;

export const Series = z.object({
  geoCode: GeoCode,
  name: z.string(),
  indicator: Indicator,
  unit: Unit,
  periodicity: Periodicity,
  source: DataSource,
  dataset: z.string(),
  points: z.array(SeriesPoint),
});
export type Series = z.infer<typeof Series>;

const csv = <T extends z.ZodTypeAny>(item: T) =>
  z.preprocess(
    (v) => (typeof v === "string" ? v.split(",").filter(Boolean) : v),
    z.array(item).min(1).max(10),
  );

/** GET /api/prices/series?geo=CA13,CA09&indicator=compraventa&unit=eur_m2&from=2015&to=2025 */
export const SeriesQuery = z.object({
  geo: csv(GeoCode),
  indicator: Indicator,
  unit: Unit.optional(),
  periodicity: Periodicity.optional(),
  from: z.coerce.number().int().optional(),
  to: z.coerce.number().int().optional(),
});
export type SeriesQuery = z.infer<typeof SeriesQuery>;

/** Latest value per zone of a level, for choropleths and rankings. */
export const SnapshotItem = z.object({
  geoCode: GeoCode,
  name: z.string(),
  value: z.number(),
  year: z.number().int(),
  period: z.number().int(),
  /** Change vs same period previous year, in %, when available */
  yoyPct: z.number().nullable(),
});
export type SnapshotItem = z.infer<typeof SnapshotItem>;

export const Snapshot = z.object({
  level: GeoLevel,
  indicator: Indicator,
  unit: Unit,
  year: z.number().int(),
  period: z.number().int(),
  items: z.array(SnapshotItem),
});
export type Snapshot = z.infer<typeof Snapshot>;

/** GET /api/prices/snapshot?level=ccaa&indicator=alquiler&unit=eur_m2[&year=2024&period=0][&parent=28] */
export const SnapshotQuery = z.object({
  level: GeoLevel,
  indicator: Indicator,
  unit: Unit,
  parent: GeoCode.optional(),
  year: z.coerce.number().int().optional(),
  period: z.coerce.number().int().min(0).max(4).optional(),
});
export type SnapshotQuery = z.infer<typeof SnapshotQuery>;

/** Socioeconomic effort indicator: years of gross household income needed / % of income spent on rent. */
export const AffordabilityItem = z.object({
  geoCode: GeoCode,
  name: z.string(),
  year: z.number().int(),
  rentEurMonth: z.number().nullable(),
  salePriceEurM2: z.number().nullable(),
  householdIncomeEurYear: z.number().nullable(),
  /** rent*12 / income * 100 */
  rentEffortPct: z.number().nullable(),
  /** (salePriceEurM2 * 80 m2) / income  — years of income for a reference 80 m² home */
  saleEffortYears: z.number().nullable(),
});
export type AffordabilityItem = z.infer<typeof AffordabilityItem>;

/** GET /api/prices/affordability?level=ccaa[&year=][&parent=] */
export const AffordabilityQuery = z.object({
  level: GeoLevel,
  parent: GeoCode.optional(),
  year: z.coerce.number().int().optional(),
});
export type AffordabilityQuery = z.infer<typeof AffordabilityQuery>;

/** GET /api/prices/meta — available indicators/units/ranges, for building filters */
export const PricesMeta = z.object({
  indicators: z.array(
    z.object({
      indicator: Indicator,
      unit: Unit,
      periodicity: Periodicity,
      source: DataSource,
      dataset: z.string(),
      levels: z.array(GeoLevel),
      minYear: z.number().int(),
      maxYear: z.number().int(),
    }),
  ),
});
export type PricesMeta = z.infer<typeof PricesMeta>;
