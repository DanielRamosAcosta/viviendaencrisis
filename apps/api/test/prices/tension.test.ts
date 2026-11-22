import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { AffordabilitySeries, ApiError, Tension } from "@viviendaencrisis/shared";
import type { PriceDoc } from "../../src/db/collections";
import { setupTestApp } from "../helpers";
import { geoFixtures } from "../fixtures/data";

const annual = (
  indicator: PriceDoc["indicator"],
  unit: PriceDoc["unit"],
  source: PriceDoc["source"],
  dataset: string,
  rows: [string, number, number][],
): PriceDoc[] =>
  rows.map(([geoCode, year, value]) => ({
    geoCode,
    indicator,
    unit,
    periodicity: "A",
    year,
    period: 0,
    value,
    source,
    dataset,
  }));

const prices: PriceDoc[] = [
  ...annual("cpi", "index", "INE", "ine-ipc-50913", [
    ["ES", 2019, 100],
    ["ES", 2024, 115],
    ["CA13", 2019, 100],
    ["CA13", 2024, 114],
  ]),
  ...annual("rent", "eur_m2", "MIVAU", "serpavi", [
    ["CA13", 2019, 10],
    ["CA13", 2024, 12],
    ["CA09", 2019, 10],
    ["CA09", 2024, 11.5],
    ["28", 2019, 10],
    ["28", 2024, 12.5],
    ["28079", 2019, 15],
    ["28079", 2024, 18],
    ["08019", 2024, 16],
    ["05019", 2019, 6],
    ["05019", 2024, 6.6],
  ]),
  ...annual("rent", "eur_month", "MIVAU", "serpavi", [
    ["CA13", 2023, 1000],
    ["CA13", 2024, 1100],
    ["CA09", 2023, 900],
    ["28", 2024, 1200],
    ["28079", 2024, 1300],
  ]),
  ...annual("household_income", "eur_year", "INE", "ine-adrh", [
    ["CA13", 2023, 40000],
    ["CA13", 2024, 44000],
    ["CA09", 2023, 36000],
    ["28", 2024, 45000],
  ]),
  ...[
    ["CA13", 2023, 1, 2900],
    ["CA13", 2024, 1, 3000],
    ["CA13", 2024, 2, 3100],
  ].map(
    ([geoCode, year, period, value]): PriceDoc => ({
      geoCode: geoCode as string,
      indicator: "sale",
      unit: "eur_m2",
      periodicity: "Q",
      year: year as number,
      period: period as number,
      value: value as number,
      source: "MIVAU",
      dataset: "mivau-valor-tasado",
    }),
  ),
];

let ctx: Awaited<ReturnType<typeof setupTestApp>>;
beforeAll(async () => {
  ctx = await setupTestApp();
  await ctx.db.collection("geodata").insertMany(geoFixtures.map((g) => ({ ...g })));
  await ctx.db.collection("price_series").insertMany(prices.map((p) => ({ ...p })));
});
afterAll(() => ctx.teardown());

const json = async (url: string, status = 200) => {
  const res = await ctx.app.request(url);
  expect(res.status).toBe(status);
  if (status === 200)
    expect(res.headers.get("cache-control")).toBe("public, max-age=3600, s-maxage=86400");
  return res.json();
};

describe("GET /api/prices/tension", () => {
  it("compares 5-year rent growth with the zone's CPI and rent effort per region", async () => {
    expect(Tension.parse(await json("/api/prices/tension?level=region"))).toEqual({
      level: "region",
      fromYear: 2019,
      toYear: 2024,
      items: [
        {
          geoCode: "CA09",
          name: "Cataluña",
          rentGrowthPct: 15,
          cpiGrowthPct: 15, // no regional CPI: falls back to Spain
          excessPp: 0,
          priceCriterion: false,
          rentEffortPct: 30, // 2023: latest year with rent and income
          effortCriterion: false,
          status: "none",
        },
        {
          geoCode: "CA13",
          name: "Comunidad de Madrid",
          rentGrowthPct: 20,
          cpiGrowthPct: 14,
          excessPp: 6,
          priceCriterion: true,
          rentEffortPct: 30,
          effortCriterion: false,
          status: "price",
        },
      ],
    });
  });

  it("uses the region's CPI for provinces", async () => {
    const { items } = Tension.parse(await json("/api/prices/tension?level=province&parent=CA13"));
    expect(items).toEqual([
      expect.objectContaining({ geoCode: "28", cpiGrowthPct: 14, excessPp: 11, status: "both" }),
    ]);
    expect(items[0].rentEffortPct).toBe(32);
  });

  it("has no effort criterion for municipalities and marks zones without growth as no_data", async () => {
    const { items } = Tension.parse(await json("/api/prices/tension?level=municipality"));
    expect(items.map((i) => [i.geoCode, i.excessPp, i.rentEffortPct, i.status])).toEqual([
      ["05019", -5, null, "none"], // province 05 unknown: Spain's CPI
      ["08019", null, null, "no_data"],
      ["28079", 6, null, "price"],
    ]);
  });

  it("honours toYear (fromYear = toYear − 5) and answers 404 without rent data", async () => {
    const tension = Tension.parse(await json("/api/prices/tension?level=region&toYear=2019"));
    expect([tension.fromYear, tension.toYear]).toEqual([2014, 2019]);
    expect(tension.items.map((i) => i.status)).toEqual(["no_data", "no_data"]);
    const err = ApiError.parse(await json("/api/prices/tension?level=country", 404));
    expect(err.error.code).toBe("not_found");
  });
});

describe("GET /api/prices/affordability/series", () => {
  it("returns yearly points and indices base 100 at the first year with rent and income", async () => {
    const [madrid, catalonia] = AffordabilitySeries.array().parse(
      await json("/api/prices/affordability/series?geo=CA13,CA09"),
    );
    expect(madrid).toEqual({
      geoCode: "CA13",
      name: "Comunidad de Madrid",
      baseYear: 2023,
      points: [
        {
          year: 2023,
          rentEurMonth: 1000,
          saleEurM2: 2900,
          householdIncomeEurYear: 40000,
          rentEffortPct: 30,
          saleEffortYears: 5.8,
          rentIndex: 100,
          incomeIndex: 100,
          saleIndex: 100,
        },
        {
          year: 2024,
          rentEurMonth: 1100,
          saleEurM2: 3050, // average of the quarters
          householdIncomeEurYear: 44000,
          rentEffortPct: 30,
          saleEffortYears: 5.55,
          rentIndex: 110,
          incomeIndex: 110,
          saleIndex: 105.17,
        },
      ],
    });
    expect(catalonia.baseYear).toBe(2023);
    expect(catalonia.points.map((p) => [p.year, p.incomeIndex])).toEqual([[2023, 100]]);
  });

  it("rejects municipalities and invalid lists", async () => {
    expect(
      ApiError.parse(await json("/api/prices/affordability/series?geo=CA13,28079", 400)).error.code,
    ).toBe("level_not_supported");
    expect(
      ApiError.parse(
        await json("/api/prices/affordability/series?geo=ES,CA01,CA02,CA03,CA04,CA05", 400),
      ).error.code,
    ).toBe("validation_error");
  });
});
