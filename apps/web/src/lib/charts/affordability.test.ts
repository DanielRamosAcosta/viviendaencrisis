import { describe, expect, it } from "vitest";
import type { AffordabilityPoint, AffordabilitySeries } from "@viviendaencrisis/shared";
import { effortRows, hasRentIndex, indexGap, indexRows } from "./affordability";

const point = (year: number, p: Partial<AffordabilityPoint> = {}): AffordabilityPoint => ({
  year,
  rentEurMonth: null,
  saleEurM2: null,
  householdIncomeEurYear: null,
  rentEffortPct: null,
  saleEffortYears: null,
  rentIndex: null,
  incomeIndex: null,
  saleIndex: null,
  ...p,
});

const zone = (
  geoCode: string,
  points: AffordabilityPoint[],
  baseYear: number | null = 2015,
): AffordabilitySeries => ({ geoCode, name: geoCode, baseYear, points });

describe("indexGap", () => {
  it("measures how many points rent grew above income at the latest common year", () => {
    const s = zone("CA13", [
      point(2016, { rentIndex: 104, incomeIndex: 102 }),
      point(2015, { rentIndex: 100, incomeIndex: 100 }),
      point(2023, { rentIndex: 145.25, incomeIndex: 121.1 }),
      // rent without income: not comparable
      point(2024, { rentIndex: 150 }),
    ]);
    expect(indexGap(s)).toEqual({
      baseYear: 2015,
      year: 2023,
      rentIndex: 145.25,
      incomeIndex: 121.1,
      gapPts: 24.2,
      leader: "rent",
    });
  });

  it("reports income ahead and treats a negligible gap as even", () => {
    const ahead = zone("CA01", [
      point(2015, { rentIndex: 100, incomeIndex: 100 }),
      point(2020, { rentIndex: 108, incomeIndex: 112 }),
    ]);
    expect(indexGap(ahead)).toMatchObject({ gapPts: -4, leader: "income" });
    const even = zone("CA02", [point(2020, { rentIndex: 110.2, incomeIndex: 110 })]);
    expect(indexGap(even)).toMatchObject({ gapPts: 0.2, leader: "even" });
  });

  it("returns null without a base year or a later comparable year", () => {
    expect(indexGap(zone("ES", [point(2022, { incomeIndex: 105 })], null))).toBeNull();
    expect(indexGap(zone("CA03", [point(2015, { rentIndex: 100, incomeIndex: 100 })]))).toBeNull();
  });
});

describe("hasRentIndex", () => {
  it("is false for Spain, which has income but no SERPAVI rent", () => {
    expect(hasRentIndex(zone("ES", [point(2022, { incomeIndex: 100 })], 2022))).toBe(false);
    expect(hasRentIndex(zone("CA13", [point(2015, { rentIndex: 100 })]))).toBe(true);
  });
});

describe("indexRows", () => {
  it("builds chronological rows from the base year with only the requested indices", () => {
    const s = zone("CA13", [
      point(2016, { rentIndex: 104, incomeIndex: 102, saleIndex: 101 }),
      point(2015, { rentIndex: 100, incomeIndex: 100, saleIndex: 100 }),
      point(2014, { saleIndex: 98 }),
    ]);
    expect(indexRows(s, ["rent", "income"])).toEqual([
      { label: "2015", year: 2015, period: 0, rent: 100, income: 100 },
      { label: "2016", year: 2016, period: 0, rent: 104, income: 102 },
    ]);
    // 2014 (before the base year) is dropped even though it has a sale index
    expect(indexRows(s, ["rent", "income", "sale"])).toHaveLength(2);
  });
});

describe("effortRows", () => {
  it("merges the rent effort of several zones by year, null where a zone has no data", () => {
    const rows = effortRows([
      zone("CA13", [point(2016, { rentEffortPct: 31.5 }), point(2015, { rentEffortPct: 29 })]),
      zone("CA09", [point(2016, { rentEffortPct: 28 }), point(2017, { rentIndex: 110 })]),
    ]);
    expect(rows).toEqual([
      { label: "2015", year: 2015, period: 0, CA13: 29, CA09: null },
      { label: "2016", year: 2016, period: 0, CA13: 31.5, CA09: 28 },
    ]);
  });
});
