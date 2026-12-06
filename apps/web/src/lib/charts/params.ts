import { type GeoLevel, type Indicator, type Unit } from "@viviendaencrisis/shared";

/** A search param as Next.js passes it: missing, single or repeated. */
type ParamValue = string | string[] | undefined;
export type SearchParams = Record<string, ParamValue>;

export const MAX_ZONES = 5;

/** Chart "measures" a user can pick: an indicator plus the unit it is shown in. */
export const MEASURES = [
  "sale_eur_m2",
  "rent_eur_month",
  "rent_eur_m2",
  "hpi_index",
  "household_income_eur_year",
] as const;
export type Measure = (typeof MEASURES)[number];

export const MEASURE_DEFS: Record<Measure, { indicator: Indicator; unit: Unit }> = {
  sale_eur_m2: { indicator: "sale", unit: "eur_m2" },
  rent_eur_month: { indicator: "rent", unit: "eur_month" },
  rent_eur_m2: { indicator: "rent", unit: "eur_m2" },
  hpi_index: { indicator: "hpi", unit: "index" },
  household_income_eur_year: { indicator: "household_income", unit: "eur_year" },
};

export const AFFORDABILITY_LEVELS = ["region", "province"] as const satisfies readonly GeoLevel[];
export const RANKING_LEVELS = [
  "region",
  "province",
  "municipality",
] as const satisfies readonly GeoLevel[];
