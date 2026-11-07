import type { AffordabilityItem } from "@viviendaencrisis/shared";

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
    rentEffortPct: rent !== null && income ? round2(((rent * 12) / income) * 100) : null,
    saleEffortYears: sale !== null && income ? round2((sale * REFERENCE_M2) / income) : null,
  };
};

const csvField = (v: string | number) => {
  const s = String(v);
  return /[",\r\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
};

/** RFC 4180 CSV. */
export const toCsv = (rows: (string | number)[][]) =>
  rows.map((r) => r.map(csvField).join(",") + "\r\n").join("");
