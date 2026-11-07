import { describe, expect, it } from "vitest";
import { affordabilityFor, toCsv, yoyPct } from "../../src/services/prices/calc";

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
