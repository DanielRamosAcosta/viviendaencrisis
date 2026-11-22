import { describe, expect, it } from "vitest";
import {
  affordabilityFor,
  affordabilityPoints,
  growthPct,
  latestRentEffort,
  tensionFor,
  toCsv,
  yoyPct,
} from "../../src/services/prices/calc";

describe("yoyPct", () => {
  it("is the % change vs the previous value, 2 decimals", () => {
    expect(yoyPct(3300, 3000)).toBe(10);
    expect(yoyPct(2640, 2400)).toBe(10);
    expect(yoyPct(1, 3)).toBe(-66.67);
  });
  it("is null without a usable previous value", () => {
    expect(yoyPct(10, undefined)).toBeNull();
    expect(yoyPct(10, 0)).toBeNull();
  });
});

describe("affordabilityFor", () => {
  const years = new Map([
    [2023, { rent: 1000, income: 40000 }],
    [2024, { rent: 1100, sale: 3050, income: 44000 }],
    [2025, { sale: 3300 }],
  ]);

  it("uses the latest year with income and some price", () => {
    expect(affordabilityFor(years)).toEqual({
      year: 2024,
      rentEurMonth: 1100,
      salePriceEurM2: 3050,
      householdIncomeEurYear: 44000,
      rentEffortPct: 30, // 1100*12/44000
      saleEffortYears: 5.55, // 3050*80/44000 = 5.545
    });
  });

  it("uses the requested year and leaves missing inputs null", () => {
    expect(affordabilityFor(years, 2025)).toEqual({
      year: 2025,
      rentEurMonth: null,
      salePriceEurM2: 3300,
      householdIncomeEurYear: null,
      rentEffortPct: null,
      saleEffortYears: null,
    });
  });

  it("falls back to the latest year with any data when income never overlaps", () => {
    expect(
      affordabilityFor(
        new Map([
          [2020, { income: 30000 }],
          [2022, { rent: 700 }],
        ]),
      )?.year,
    ).toBe(2022);
  });

  it("is null when there is no data for the zone/year", () => {
    expect(affordabilityFor(new Map())).toBeNull();
    expect(affordabilityFor(years, 2010)).toBeNull();
  });
});

describe("growthPct", () => {
  it("is the % growth between two values, null when one is missing", () => {
    expect(growthPct(10, 12)).toBe(20);
    expect(growthPct(97.314, 115.333)).toBe(18.52);
    expect(growthPct(undefined, 12)).toBeNull();
    expect(growthPct(10, undefined)).toBeNull();
  });
});

describe("latestRentEffort", () => {
  const years = new Map([
    [2022, { rent: 900, income: 36000 }],
    [2023, { rent: 1000 }],
    [2025, { rent: 1300, income: 40000 }],
  ]);
  it("uses the latest year ≤ toYear with both rent and income", () => {
    expect(latestRentEffort(years, 2024)).toBe(30);
    expect(latestRentEffort(years, 2025)).toBe(39);
  });
  it("is null when no year has both", () => {
    expect(latestRentEffort(years, 2021)).toBeNull();
  });
});

describe("tensionFor", () => {
  const prices = { rentFrom: 10, rentTo: 12, cpiFrom: 100, cpiTo: 114 };
  it("flags both criteria when rent outgrows CPI by > 3 pp and effort > 30 %", () => {
    expect(tensionFor({ ...prices, rentEffortPct: 32 })).toEqual({
      rentGrowthPct: 20,
      cpiGrowthPct: 14,
      excessPp: 6,
      priceCriterion: true,
      rentEffortPct: 32,
      effortCriterion: true,
      status: "both",
    });
  });
  it("derives price / effort / none / no_data", () => {
    expect(tensionFor({ ...prices, rentEffortPct: 30 }).status).toBe("price");
    expect(tensionFor({ ...prices, rentEffortPct: null }).status).toBe("price");
    expect(tensionFor({ ...prices, cpiTo: 117, rentEffortPct: 31 }).status).toBe("effort");
    expect(tensionFor({ ...prices, cpiTo: 117, rentEffortPct: null }).status).toBe("none");
    expect(tensionFor({ rentTo: 12, cpiFrom: 100, cpiTo: 114, rentEffortPct: null })).toEqual({
      rentGrowthPct: null,
      cpiGrowthPct: 14,
      excessPp: null,
      priceCriterion: null,
      rentEffortPct: null,
      effortCriterion: null,
      status: "no_data",
    });
  });
  it("treats exactly 3 pp as not exceeding", () => {
    expect(tensionFor({ ...prices, cpiTo: 117, rentEffortPct: null }).priceCriterion).toBe(false);
  });
});

describe("affordabilityPoints", () => {
  it("indexes every year to the first one with rent and income", () => {
    const { baseYear, points } = affordabilityPoints(
      new Map([
        [2024, { rent: 1100, sale: 3050, income: 44000 }],
        [2022, { sale: 2800 }],
        [2023, { rent: 1000, sale: 2900, income: 40000 }],
      ]),
    );
    expect(baseYear).toBe(2023);
    expect(points.map((p) => p.year)).toEqual([2022, 2023, 2024]);
    expect(points[0]).toEqual({
      year: 2022,
      rentEurMonth: null,
      saleEurM2: 2800,
      householdIncomeEurYear: null,
      rentEffortPct: null,
      saleEffortYears: null,
      rentIndex: null,
      incomeIndex: null,
      saleIndex: 96.55,
    });
    expect(points[2]).toEqual({
      year: 2024,
      rentEurMonth: 1100,
      saleEurM2: 3050,
      householdIncomeEurYear: 44000,
      rentEffortPct: 30,
      saleEffortYears: 5.55,
      rentIndex: 110,
      incomeIndex: 110,
      saleIndex: 105.17,
    });
  });
  it("has no base year (and no indices) when rent and income never coincide", () => {
    const { baseYear, points } = affordabilityPoints(new Map([[2024, { sale: 3000 }]]));
    expect(baseYear).toBeNull();
    expect(points[0].saleIndex).toBeNull();
  });
});

describe("toCsv", () => {
  it("escapes commas, quotes and newlines and ends lines with CRLF", () => {
    expect(
      toCsv([
        ["name", "value"],
        ["Palmas, Las", 1.5],
        ['Say "hi"', 2],
        ["line\nbreak", 3],
      ]),
    ).toBe('name,value\r\n"Palmas, Las",1.5\r\n"Say ""hi""",2\r\n"line\nbreak",3\r\n');
  });
});
