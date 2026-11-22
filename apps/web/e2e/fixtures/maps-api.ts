import type { Page, Route } from "@playwright/test";

/** Deterministic fixtures for the maps specs (the real API is not needed). */

const PROVINCES: [string, string, number][] = [
  ["28", "Madrid", 4100],
  ["08", "Barcelona", 3900],
  ["07", "Illes Balears", 4300],
  ["46", "Valencia/València", 2100],
  ["41", "Sevilla", 1700],
  ["05", "Ávila", 900],
  ["35", "Las Palmas", 2200],
  ["38", "Santa Cruz de Tenerife", 2300],
];
const MADRID_MUNICIPALITIES: [string, string, number][] = [
  ["28079", "Madrid", 5200],
  ["28065", "Getafe", 2600],
  ["28006", "Alcobendas", 3900],
];
const ZONES = {
  "28065": {
    code: "28065",
    level: "municipality",
    name: "Getafe",
    parentCode: "28",
    properties: { population: 196337, populationYear: 2026, areaKm2: 78.74 },
  },
  "28": { code: "28", level: "province", name: "Madrid", parentCode: "CA13", properties: {} },
  CA13: {
    code: "CA13",
    level: "region",
    name: "Comunidad de Madrid",
    parentCode: "ES",
    properties: {},
  },
} as const;

const item = ([geoCode, name, value]: [string, string, number], i: number) => ({
  geoCode,
  name,
  value,
  year: 2026,
  period: 2,
  yoyPct: i % 3 === 2 ? null : 5 + i,
});

/** Madrid: price criterion; Barcelona: both; Baleares: none; Valencia: no data. */
const tensionItem = (geoCode: string, name: string, i: number) => {
  const status = (["price", "both", "none", "no_data"] as const)[i];
  const growth = status === "no_data" ? null : [26.4, 31.6, 18.1][i];
  return {
    geoCode,
    name,
    rentGrowthPct: growth,
    cpiGrowthPct: 18.7,
    excessPp: growth === null ? null : Math.round((growth - 18.7) * 10) / 10,
    priceCriterion: growth === null ? null : growth - 18.7 > 3,
    rentEffortPct: status === "both" ? 31.2 : 18.5,
    effortCriterion: status === "both",
    status,
  };
};

const json = (route: Route, body: unknown, status = 200) =>
  route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });

export interface MockOptions {
  /** Make the snapshot endpoint fail with a 500. */
  failSnapshot?: boolean;
}

/** Intercepts the geo and prices API calls with fixture data. */
export async function mockApi(page: Page, opts: MockOptions = {}) {
  // Matches the data endpoints on whatever API origin the build points at (NEXT_PUBLIC_API_URL).
  await page.route(/\/api\/(prices|geo)(\/|\?|$)/, async (route) => {
    const url = new URL(route.request().url());
    const q = url.searchParams;
    switch (url.pathname) {
      case "/api/prices/snapshot": {
        if (opts.failSnapshot)
          return json(route, { error: { code: "boom", message: "boom" } }, 500);
        const level = q.get("level");
        let rows: [string, string, number][] = [];
        if (q.get("parent") === "28") rows = MADRID_MUNICIPALITIES;
        else if (level === "province") rows = PROVINCES;
        return json(route, {
          level,
          indicator: q.get("indicator"),
          unit: q.get("unit"),
          year: 2026,
          period: 2,
          items: rows.map(item),
        });
      }
      case "/api/prices/tension":
        return json(route, {
          level: q.get("level"),
          fromYear: 2019,
          toYear: 2024,
          items: PROVINCES.slice(0, 4).map(([geoCode, name], i) => tensionItem(geoCode, name, i)),
        });
      case "/api/prices/series": {
        const geo = q.get("geo") ?? "28";
        return json(route, [
          {
            geoCode: geo,
            name: geo,
            indicator: q.get("indicator"),
            unit: q.get("unit") ?? "eur_m2",
            periodicity: "A",
            source: "MIVAU",
            dataset: "fixture",
            points: [2021, 2022, 2023, 2024, 2025].map((year, i) => ({
              year,
              period: 0,
              label: String(year),
              value: 800 + i * 60,
            })),
          },
        ]);
      }
      case "/api/geo":
        return json(
          route,
          (q.get("q") ?? "").toLowerCase().startsWith("ge") ? [ZONES["28065"]] : [],
        );
      case "/api/geo/locate":
        return json(route, ZONES["28065"]);
      default: {
        const code = url.pathname.replace("/api/geo/", "") as keyof typeof ZONES;
        return code in ZONES
          ? json(route, ZONES[code])
          : json(route, { error: { code: "not_found", message: "x" } }, 404);
      }
    }
  });
}
