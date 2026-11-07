import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  AffordabilityItem,
  ApiError,
  PricesMeta,
  Series,
  Snapshot,
} from "@viviendaencrisis/shared";
import { setupTestApp } from "../helpers";
import { seed } from "../fixtures/data";

let ctx: Awaited<ReturnType<typeof setupTestApp>>;
beforeAll(async () => {
  ctx = await setupTestApp();
  await seed(ctx.db);
});
afterAll(() => ctx.teardown());

const get = (url: string) => ctx.app.request(url);
const ok = async (url: string) => {
  const res = await get(url);
  expect(res.status).toBe(200);
  expect(res.headers.get("cache-control")).toBe("public, max-age=3600, s-maxage=86400");
  return res.json();
};
const errorCode = async (url: string, status: number) => {
  const res = await get(url);
  expect(res.status).toBe(status);
  return ApiError.parse(await res.json()).error.code;
};

describe("GET /api/prices/meta", () => {
  it("lists every indicator/unit/dataset with its levels and year range", async () => {
    const { indicators } = PricesMeta.parse(await ok("/api/prices/meta"));
    expect(indicators).toHaveLength(6);
    expect(indicators).toContainEqual({
      indicator: "sale",
      unit: "eur_m2",
      periodicity: "Q",
      source: "MIVAU",
      dataset: "mivau-valor-tasado",
      levels: ["region", "province"],
      minYear: 2024,
      maxYear: 2025,
    });
    expect(indicators).toContainEqual(
      expect.objectContaining({
        indicator: "rent",
        unit: "eur_month",
        levels: ["region", "municipality"],
      }),
    );
    expect(indicators).toContainEqual(
      expect.objectContaining({ indicator: "hpi", levels: ["country", "region"] }),
    );
  });
});

describe("GET /api/prices/series", () => {
  it("returns one sorted series per requested zone, in request order", async () => {
    const series = Series.array().parse(
      await ok("/api/prices/series?geo=CA13,CA09&indicator=sale&from=2025"),
    );
    expect(series.map((s) => [s.geoCode, s.name])).toEqual([
      ["CA13", "Comunidad de Madrid"],
      ["CA09", "Cataluña"],
    ]);
    expect(series[0]).toMatchObject({
      unit: "eur_m2",
      periodicity: "Q",
      source: "MIVAU",
      dataset: "mivau-valor-tasado",
    });
    expect(series[0]!.points).toEqual([
      { year: 2025, period: 1, label: "2025-Q1", value: 3200 },
      { year: 2025, period: 2, label: "2025-Q2", value: 3150 },
    ]);
  });

  it("splits units into separate series unless a unit is given", async () => {
    const all = Series.array().parse(await ok("/api/prices/series?geo=CA13&indicator=rent"));
    expect(all.map((s) => s.unit).sort()).toEqual(["eur_m2", "eur_month"]);
    const month = Series.array().parse(
      await ok("/api/prices/series?geo=CA13&indicator=rent&unit=eur_month&to=2023"),
    );
    expect(month).toHaveLength(1);
    expect(month[0]!.points).toEqual([{ year: 2023, period: 0, label: "2023", value: 1000 }]);
  });

  it("returns an empty list for zones without data", async () => {
    expect(await ok("/api/prices/series?geo=05019&indicator=hpi")).toEqual([]);
  });

  it("rejects more than 10 zones or a missing indicator", async () => {
    const geo = Array.from({ length: 11 }, (_, i) => String(i + 10)).join(",");
    expect(await errorCode(`/api/prices/series?geo=${geo}&indicator=sale`, 400)).toBe(
      "validation_error",
    );
    expect(await errorCode("/api/prices/series?geo=CA13", 400)).toBe("validation_error");
  });
});

describe("GET /api/prices/snapshot", () => {
  it("uses the latest period of the level and computes the year-on-year change", async () => {
    const snap = Snapshot.parse(
      await ok("/api/prices/snapshot?level=region&indicator=sale&unit=eur_m2"),
    );
    expect(snap).toEqual({
      level: "region",
      indicator: "sale",
      unit: "eur_m2",
      year: 2025,
      period: 2,
      items: [
        { geoCode: "CA09", name: "Cataluña", value: 2640, year: 2025, period: 2, yoyPct: 10 },
        {
          geoCode: "CA13",
          name: "Comunidad de Madrid",
          value: 3150,
          year: 2025,
          period: 2,
          yoyPct: 5,
        },
      ],
    });
  });

  it("honours an explicit year/period and returns null yoy without previous data", async () => {
    const snap = Snapshot.parse(
      await ok("/api/prices/snapshot?level=region&indicator=sale&unit=eur_m2&year=2024"),
    );
    expect([snap.year, snap.period]).toEqual([2024, 4]);
    expect(snap.items.map((i) => [i.geoCode, i.value, i.yoyPct])).toEqual([
      ["CA09", 2600, null],
      ["CA13", 3100, null],
    ]);
  });

  it("filters by parent", async () => {
    const snap = Snapshot.parse(
      await ok("/api/prices/snapshot?level=province&indicator=sale&unit=eur_m2&parent=CA13"),
    );
    expect(snap.items).toEqual([
      { geoCode: "28", name: "Madrid", value: 3355, year: 2025, period: 2, yoyPct: 10 },
    ]);
  });

  it("answers 404 when there is no data for the level", async () => {
    expect(
      await errorCode("/api/prices/snapshot?level=municipality&indicator=hpi&unit=index", 404),
    ).toBe("not_found");
  });
});

describe("GET /api/prices/affordability", () => {
  it("computes rent effort and years of income per region with the latest usable year", async () => {
    const items = AffordabilityItem.array().parse(
      await ok("/api/prices/affordability?level=region"),
    );
    expect(items).toEqual([
      {
        geoCode: "CA09",
        name: "Cataluña",
        year: 2024,
        rentEurMonth: null,
        salePriceEurM2: 2500, // average of the 2024 quarters
        householdIncomeEurYear: 38000,
        rentEffortPct: null,
        saleEffortYears: 5.26,
      },
      {
        geoCode: "CA13",
        name: "Comunidad de Madrid",
        year: 2024,
        rentEurMonth: 1100,
        salePriceEurM2: 3050,
        householdIncomeEurYear: 44000,
        rentEffortPct: 30,
        saleEffortYears: 5.55,
      },
    ]);
  });

  it("honours year and parent", async () => {
    const y2023 = AffordabilityItem.array().parse(
      await ok("/api/prices/affordability?level=region&year=2023"),
    );
    expect(y2023.map((i) => [i.geoCode, i.rentEffortPct, i.saleEffortYears])).toEqual([
      ["CA09", 30, null],
      ["CA13", 30, null],
    ]);
    const provinces = AffordabilityItem.array().parse(
      await ok("/api/prices/affordability?level=province&parent=CA13"),
    );
    expect(provinces).toEqual([
      expect.objectContaining({ geoCode: "28", year: 2024, saleEffortYears: 5.42 }),
    ]);
  });

  it("rejects the municipality level (no household income there)", async () => {
    expect(await errorCode("/api/prices/affordability?level=municipality", 400)).toBe(
      "level_not_supported",
    );
  });
});

describe("GET /api/prices/export.csv", () => {
  it("downloads the series as CSV", async () => {
    const res = await get("/api/prices/export.csv?geo=CA13,ES&indicator=hpi");
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("text/csv; charset=utf-8");
    expect(res.headers.get("content-disposition")).toBe(
      'attachment; filename="vivienda-en-crisis-hpi.csv"',
    );
    expect(await res.text()).toBe(
      "geo_code,name,indicator,unit,periodicity,year,period,label,value,source,dataset\r\n" +
        "CA13,Comunidad de Madrid,hpi,index,Q,2025,1,2025-Q1,180.25,INE,ine-ipv-25171\r\n" +
        "ES,España,hpi,index,Q,2025,1,2025-Q1,160.5,INE,ine-ipv-25171\r\n",
    );
  });

  it("validates like the series endpoint", async () => {
    expect(await errorCode("/api/prices/export.csv?indicator=hpi", 400)).toBe("validation_error");
  });
});
