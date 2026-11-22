import type {
  AffordabilityItem,
  AffordabilityPoint,
  AffordabilitySeries,
  TensionItem,
} from "@viviendaencrisis/shared";

const round2 = (n: number) => Math.round(n * 100) / 100;

/** % change vs the same period of the previous year; null when there is nothing to compare with. */
export const yoyPct = (current: number, previous: number | undefined) =>
  previous ? round2((current / previous - 1) * 100) : null;

/** Reference home size for saleEffortYears (memoir, affordability indicator). */
const REFERENCE_M2 = 80;

export interface YearInputs {
  rent?: number;
  sale?: number;
  income?: number;
}

/** % of household income spent on rent (rent €/month × 12 / income €/year). */
const rentEffortPct = (rent: number | null, income: number | null) =>
  rent !== null && income ? round2(((rent * 12) / income) * 100) : null;

/** Years of household income needed to buy a reference 80 m² home. */
const saleEffortYears = (sale: number | null, income: number | null) =>
  sale !== null && income ? round2((sale * REFERENCE_M2) / income) : null;

/**
 * Affordability of one zone. Year: the requested one, else the latest with income and at least one price,
 * else the latest with any data. Missing inputs stay null: values are never invented.
 */
export const affordabilityFor = (
  byYear: Map<number, YearInputs>,
  requestedYear?: number,
): Omit<AffordabilityItem, "geoCode" | "name"> | null => {
  const years = [...byYear.keys()].sort((a, b) => b - a);
  const year =
    requestedYear ??
    years.find((y) => {
      const v = byYear.get(y)!;
      return v.income !== undefined && (v.rent !== undefined || v.sale !== undefined);
    }) ??
    years[0];
  const v = year === undefined ? undefined : byYear.get(year);
  if (year === undefined || !v) return null;
  const { rent = null, sale = null, income = null } = v;
  return {
    year,
    rentEurMonth: rent,
    salePriceEurM2: sale,
    householdIncomeEurYear: income,
    rentEffortPct: rentEffortPct(rent, income),
    saleEffortYears: saleEffortYears(sale, income),
  };
};

/** Rent effort of the latest year ≤ toYear where both rent and income exist; null when none. */
export const latestRentEffort = (byYear: Map<number, YearInputs>, toYear: number) => {
  const year = [...byYear.keys()]
    .filter((y) => y <= toYear)
    .sort((a, b) => b - a)
    .find((y) => byYear.get(y)!.rent !== undefined && byYear.get(y)!.income !== undefined);
  return year === undefined
    ? null
    : rentEffortPct(byYear.get(year)!.rent!, byYear.get(year)!.income!);
};

/** % growth between two values; null when either is missing. */
export const growthPct = (from: number | undefined, to: number | undefined) =>
  from && to !== undefined ? round2((to / from - 1) * 100) : null;

/** Thresholds of the Ley 12/2023 approximation (see TensionItem). */
const EXCESS_PP_THRESHOLD = 3;
const EFFORT_PCT_THRESHOLD = 30;

export interface TensionInputs {
  rentFrom?: number;
  rentTo?: number;
  cpiFrom?: number;
  cpiTo?: number;
  rentEffortPct: number | null;
}

export const tensionFor = (i: TensionInputs): Omit<TensionItem, "geoCode" | "name"> => {
  const rentGrowthPct = growthPct(i.rentFrom, i.rentTo);
  const cpiGrowthPct = growthPct(i.cpiFrom, i.cpiTo);
  const excessPp =
    rentGrowthPct !== null && cpiGrowthPct !== null ? round2(rentGrowthPct - cpiGrowthPct) : null;
  const priceCriterion = excessPp === null ? null : excessPp > EXCESS_PP_THRESHOLD;
  const effortCriterion = i.rentEffortPct === null ? null : i.rentEffortPct > EFFORT_PCT_THRESHOLD;
  let status: TensionItem["status"] = "none";
  if (priceCriterion && effortCriterion) status = "both";
  else if (priceCriterion) status = "price";
  else if (effortCriterion) status = "effort";
  else if (priceCriterion === null && effortCriterion === null) status = "no_data";
  return {
    rentGrowthPct,
    cpiGrowthPct,
    excessPp,
    priceCriterion,
    rentEffortPct: i.rentEffortPct,
    effortCriterion,
    status,
  };
};

const indexOf = (value: number | null, base: number | null) =>
  value !== null && base ? round2((value / base) * 100) : null;

/**
 * Yearly affordability of one zone (every year with any input). Indices are base 100 at the first year
 * where rent and income both exist; null when there is no such year or the input is missing.
 */
export const affordabilityPoints = (
  byYear: Map<number, YearInputs>,
): Pick<AffordabilitySeries, "baseYear" | "points"> => {
  const years = [...byYear.keys()].sort((a, b) => a - b);
  const baseYear =
    years.find((y) => byYear.get(y)!.rent !== undefined && byYear.get(y)!.income !== undefined) ??
    null;
  const base = baseYear === null ? {} : byYear.get(baseYear)!;
  const points = years.map((year): AffordabilityPoint => {
    const { rent = null, sale = null, income = null } = byYear.get(year)!;
    return {
      year,
      rentEurMonth: rent,
      saleEurM2: sale,
      householdIncomeEurYear: income,
      rentEffortPct: rentEffortPct(rent, income),
      saleEffortYears: saleEffortYears(sale, income),
      rentIndex: indexOf(rent, base.rent ?? null),
      incomeIndex: indexOf(income, base.income ?? null),
      saleIndex: indexOf(sale, base.sale ?? null),
    };
  });
  return { baseYear, points };
};

const csvField = (v: string | number) => {
  const s = String(v);
  return /[",\r\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
};

/** RFC 4180 CSV. */
export const toCsv = (rows: (string | number)[][]) =>
  rows.map((r) => r.map(csvField).join(",") + "\r\n").join("");
