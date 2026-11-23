import { describe, expect, it } from "vitest";
import type { AffordabilitySeries } from "@viviendaencrisis/shared";
import {
  buildStatements,
  mostStriking,
  REGION_CODES,
  summarizeSeries,
  type RegionFacts,
} from "./regionFacts";

const facts = (over: Partial<RegionFacts> = {}): RegionFacts => ({
  code: "CA10",
  growth: { baseYear: 2015, year: 2024, rentPct: 50.2, incomePct: 45.3 },
  effort: { pct: 17.35, year: 2024 },
  sale: { value: 1935.4, yoyPct: 15.74, year: 2026, period: 2 },
  tension: "price",
  ...over,
});

const keyOf = (f: RegionFacts, kind: string) =>
  buildStatements(f).find((s) => s.kind === kind)?.key;

describe("buildStatements", () => {
  it("lists the four statements in poster order", () => {
    expect(buildStatements(facts()).map((s) => s.kind)).toEqual([
      "growth",
      "effort",
      "sale",
      "tension",
    ]);
  });

  describe("rent vs income (honest wording)", () => {
    it("says rent ran ahead when it grew more than income", () => {
      const [growth] = buildStatements(facts());
      expect(growth).toMatchObject({
        key: "rentAhead",
        figure: 50.2,
        values: { rent: 50.2, income: 45.3, base: 2015 },
      });
    });

    it("admits it when income grew more than rent", () => {
      const f = facts({ growth: { baseYear: 2015, year: 2024, rentPct: 20, incomePct: 35.95 } });
      expect(keyOf(f, "growth")).toBe("incomeAhead");
    });

    it("calls it even when both are within a point", () => {
      const f = facts({ growth: { baseYear: 2015, year: 2024, rentPct: 40, incomePct: 39.08 } });
      expect(keyOf(f, "growth")).toBe("even");
    });

    it("says rent fell when it went down, with a positive figure in the sentence", () => {
      const f = facts({ growth: { baseYear: 2015, year: 2024, rentPct: -3.5, incomePct: 10 } });
      const [growth] = buildStatements(f);
      expect(growth).toMatchObject({ key: "rentFell", figure: -3.5, values: { rent: 3.5 } });
    });
  });

  it("flags rent effort above 30 % as overburden", () => {
    expect(keyOf(facts(), "effort")).toBe("effort");
    expect(keyOf(facts({ effort: { pct: 31.2, year: 2024 } }), "effort")).toBe("effortBurden");
  });

  it("words the sale price by the sign of its yearly change", () => {
    expect(keyOf(facts(), "sale")).toBe("saleUp");
    const down = facts({ sale: { value: 1000, yoyPct: -2.04, year: 2026, period: 2 } });
    expect(buildStatements(down).find((s) => s.kind === "sale")).toMatchObject({
      key: "saleDown",
      values: { value: 1000, yoy: 2 },
    });
    expect(
      keyOf(facts({ sale: { value: 1000, yoyPct: null, year: 2026, period: 2 } }), "sale"),
    ).toBe("saleFlat");
  });

  it("maps the tension status to yes/no and skips it without data", () => {
    expect(keyOf(facts({ tension: "both" }), "tension")).toBe("tensionYes");
    expect(keyOf(facts({ tension: "none" }), "tension")).toBe("tensionNo");
    expect(keyOf(facts({ tension: "no_data" }), "tension")).toBeUndefined();
  });

  it("leaves out statements without data", () => {
    const f = facts({ growth: null, effort: null, sale: null, tension: null });
    expect(buildStatements(f)).toEqual([]);
  });
});

describe("summarizeSeries", () => {
  const point = (year: number, rentIndex: number | null, incomeIndex: number | null) => ({
    year,
    rentEurMonth: null,
    saleEurM2: null,
    householdIncomeEurYear: null,
    rentEffortPct: incomeIndex == null ? null : 18,
    saleEffortYears: null,
    rentIndex,
    incomeIndex,
    saleIndex: null,
  });
  const series = (baseYear: number | null, points: ReturnType<typeof point>[]) =>
    ({ geoCode: "CA13", name: "Madrid", baseYear, points }) satisfies AffordabilitySeries;

  it("measures growth from the base year to the last year with both indices", () => {
    const s = series(2015, [
      point(2014, 98, null),
      point(2015, 100, 100),
      point(2024, 140.42, 139.5),
    ]);
    expect(summarizeSeries(s)).toEqual({
      growth: { baseYear: 2015, year: 2024, rentPct: 40.4, incomePct: 39.5 },
      effort: { pct: 18, year: 2024 },
    });
  });

  it("has no growth when the base year is the only year (nothing to compare)", () => {
    expect(summarizeSeries(series(2024, [point(2024, 100, 100)])).growth).toBeNull();
    expect(summarizeSeries(series(null, [point(2024, null, null)])).growth).toBeNull();
    expect(summarizeSeries(undefined)).toEqual({ growth: null, effort: null });
  });
});

describe("mostStriking", () => {
  it("picks the region whose sale price rose the most in a year", () => {
    const a = facts({ code: "CA01", sale: { value: 1, yoyPct: 13.8, year: 2026, period: 2 } });
    const b = facts({ code: "CA10" });
    const c = facts({ code: "CA18", sale: null });
    expect(mostStriking([a, b, c])?.code).toBe("CA10");
    expect(mostStriking([c])).toBeNull();
  });

  it("covers the 19 regions", () => {
    expect(REGION_CODES).toHaveLength(19);
    expect(REGION_CODES.at(-1)).toBe("CA19");
  });
});
