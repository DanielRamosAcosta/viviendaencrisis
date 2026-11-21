import { z } from "zod";
import { GeoCode, GeoLevel } from "./geo";

/** cpi = INE consumer price index (annual average, base 2021=100), used by the tension indicator. */
export const Indicator = z.enum(["rent", "sale", "household_income", "hpi", "cpi"]);
export type Indicator = z.infer<typeof Indicator>;

export const Unit = z.enum(["eur_month", "eur_m2", "eur_year", "index"]);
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
  /** Label: "2024-Q3" for quarters, "2024" for annual */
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

const csv = <T extends z.ZodType>(item: T) =>
  z.preprocess(
    (v) => (typeof v === "string" ? v.split(",").filter(Boolean) : v),
    z.array(item).min(1).max(10),
  );

/** GET /api/prices/series?geo=CA13,CA09&indicator=sale&unit=eur_m2&from=2015&to=2025 */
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

/** GET /api/prices/snapshot?level=region&indicator=rent&unit=eur_m2[&year=2024&period=0][&parent=28] */
export const SnapshotQuery = z.object({
  level: GeoLevel,
  indicator: Indicator,
  unit: Unit,
  parent: GeoCode.optional(),
  year: z.coerce.number().int().optional(),
  period: z.coerce.number().int().min(0).max(4).optional(),
});
export type SnapshotQuery = z.infer<typeof SnapshotQuery>;

/** Affordability: % of household income spent on rent, and years of income to buy a reference 80 m² home. */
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

/** GET /api/prices/affordability?level=region[&year=][&parent=] */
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

/**
 * Tension indicator — APPROXIMATION of the "zona de mercado residencial tensionado" criteria of Ley 12/2023
 * (not the official declaration):
 *  - effort criterion: rent effort (rent €/month × 12 / household income) > 30 % (regions/provinces only; no
 *    municipal income data; utilities are not included, so it underestimates the legal ratio)
 *  - price criterion: 5-year rent growth (SERPAVI €/m²) exceeds CPI growth over the same years by > 3 points
 */
export const TensionStatus = z.enum(["both", "price", "effort", "none", "no_data"]);
export type TensionStatus = z.infer<typeof TensionStatus>;

export const TensionItem = z.object({
  geoCode: GeoCode,
  name: z.string(),
  rentGrowthPct: z.number().nullable(),
  cpiGrowthPct: z.number().nullable(),
  /** rentGrowthPct − cpiGrowthPct, in percentage points */
  excessPp: z.number().nullable(),
  priceCriterion: z.boolean().nullable(),
  rentEffortPct: z.number().nullable(),
  effortCriterion: z.boolean().nullable(),
  status: TensionStatus,
});
export type TensionItem = z.infer<typeof TensionItem>;

export const Tension = z.object({
  level: GeoLevel,
  fromYear: z.number().int(),
  toYear: z.number().int(),
  items: z.array(TensionItem),
});
export type Tension = z.infer<typeof Tension>;

/** GET /api/prices/tension?level=municipality[&parent=28][&toYear=2024] — fromYear = toYear − 5 */
export const TensionQuery = z.object({
  level: GeoLevel,
  parent: GeoCode.optional(),
  toYear: z.coerce.number().int().optional(),
});
export type TensionQuery = z.infer<typeof TensionQuery>;

/** Yearly affordability for one zone; indices are base 100 at `baseYear` (first common year). */
export const AffordabilityPoint = z.object({
  year: z.number().int(),
  rentEurMonth: z.number().nullable(),
  saleEurM2: z.number().nullable(),
  householdIncomeEurYear: z.number().nullable(),
  rentEffortPct: z.number().nullable(),
  saleEffortYears: z.number().nullable(),
  rentIndex: z.number().nullable(),
  incomeIndex: z.number().nullable(),
  saleIndex: z.number().nullable(),
});
export type AffordabilityPoint = z.infer<typeof AffordabilityPoint>;

export const AffordabilitySeries = z.object({
  geoCode: GeoCode,
  name: z.string(),
  baseYear: z.number().int().nullable(),
  points: z.array(AffordabilityPoint),
});
export type AffordabilitySeries = z.infer<typeof AffordabilitySeries>;

/** GET /api/prices/affordability/series?geo=ES,CA13 (≤5; country/region/province — no municipal income) */
export const AffordabilitySeriesQuery = z.object({
  geo: z.preprocess(
    (v) => (typeof v === "string" ? v.split(",").filter(Boolean) : v),
    z.array(GeoCode).min(1).max(5),
  ),
});
export type AffordabilitySeriesQuery = z.infer<typeof AffordabilitySeriesQuery>;
