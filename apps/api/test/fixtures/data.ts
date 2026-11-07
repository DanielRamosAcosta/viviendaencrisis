import type { Db } from "mongodb";
import type { GeoDoc, PriceDoc } from "../../src/db/collections";

const square = (lng0: number, lat0: number, lng1: number, lat1: number) => ({
  type: "Polygon" as const,
  coordinates: [
    [
      [lng0, lat0],
      [lng1, lat0],
      [lng1, lat1],
      [lng0, lat1],
      [lng0, lat0],
    ],
  ],
});

/** Small slice of the real ETL output: Madrid and Catalonia plus a few municipalities. */
export const geoFixtures: GeoDoc[] = [
  {
    code: "ES",
    level: "country",
    name: "España",
    parentCode: null,
    geometry: null,
    properties: { population: 49_000_000 },
  },
  {
    code: "CA13",
    level: "region",
    name: "Comunidad de Madrid",
    parentCode: "ES",
    geometry: square(-4.6, 39.8, -3.0, 41.2),
    properties: { population: 7_000_000, areaKm2: 8028 },
  },
  {
    code: "CA09",
    level: "region",
    name: "Cataluña",
    parentCode: "ES",
    geometry: square(0.1, 40.5, 3.4, 42.9),
    properties: { population: 8_000_000 },
  },
  {
    code: "28",
    level: "province",
    name: "Madrid",
    parentCode: "CA13",
    geometry: square(-4.6, 39.8, -3.0, 41.2),
    properties: { population: 7_000_000 },
  },
  {
    code: "08",
    level: "province",
    name: "Barcelona",
    parentCode: "CA09",
    geometry: null,
    properties: { population: 5_800_000 },
  },
  {
    code: "28079",
    level: "municipality",
    name: "Madrid",
    parentCode: "28",
    geometry: square(-3.9, 40.3, -3.5, 40.6),
    properties: { population: 3_400_000 },
  },
  {
    code: "45087",
    level: "municipality",
    name: "Madridejos",
    parentCode: "45",
    geometry: null,
    properties: { population: 10_000 },
  },
  {
    code: "05019",
    level: "municipality",
    name: "Ávila",
    parentCode: "05",
    geometry: null,
    properties: { population: 58_000 },
  },
  {
    code: "08019",
    level: "municipality",
    name: "Barcelona",
    parentCode: "08",
    geometry: null,
    properties: { population: 1_600_000 },
  },
];

type Obs = Pick<PriceDoc, "geoCode" | "year" | "period" | "value">;
const series = (
  base: Omit<PriceDoc, keyof Obs>,
  rows: [string, number, number, number][],
): PriceDoc[] =>
  rows.map(([geoCode, year, period, value]) => ({ ...base, geoCode, year, period, value }));

const sale = {
  indicator: "sale",
  unit: "eur_m2",
  periodicity: "Q",
  source: "MIVAU",
  dataset: "mivau-valor-tasado",
} as const;
const saleMun = { ...sale, dataset: "mivau-valor-tasado-mun" } as const;
const rentMonth = {
  indicator: "rent",
  unit: "eur_month",
  periodicity: "A",
  source: "MIVAU",
  dataset: "serpavi",
} as const;
const rentM2 = { ...rentMonth, unit: "eur_m2" } as const;
const income = {
  indicator: "household_income",
  unit: "eur_year",
  periodicity: "A",
  source: "INE",
  dataset: "ine-adrh",
} as const;
const hpi = {
  indicator: "hpi",
  unit: "index",
  periodicity: "Q",
  source: "INE",
  dataset: "ine-ipv-25171",
} as const;

export const priceFixtures: PriceDoc[] = [
  // inserted out of order on purpose: the API must sort points
  ...series(sale, [
    ["CA13", 2025, 2, 3150],
    ["CA13", 2024, 1, 3000],
    ["CA13", 2024, 2, 3000],
    ["CA13", 2024, 3, 3100],
    ["CA13", 2024, 4, 3100],
    ["CA13", 2025, 1, 3200],
    ["CA09", 2024, 1, 2400],
    ["CA09", 2024, 2, 2400],
    ["CA09", 2024, 3, 2600],
    ["CA09", 2024, 4, 2600],
    ["CA09", 2025, 1, 2700],
    ["CA09", 2025, 2, 2640],
    ["28", 2024, 2, 3050],
    ["28", 2025, 2, 3355],
  ]),
  ...series(saleMun, [["28079", 2025, 2, 4500]]),
  ...series(rentMonth, [
    ["CA13", 2023, 0, 1000],
    ["CA13", 2024, 0, 1100],
    ["CA09", 2023, 0, 900],
    ["28079", 2024, 0, 1300],
  ]),
  ...series(rentM2, [
    ["CA13", 2023, 0, 14],
    ["CA13", 2024, 0, 15.4],
    ["CA09", 2024, 0, 13],
  ]),
  ...series(income, [
    ["CA13", 2023, 0, 40000],
    ["CA13", 2024, 0, 44000],
    ["CA09", 2023, 0, 36000],
    ["CA09", 2024, 0, 38000],
    ["28", 2024, 0, 45000],
  ]),
  ...series(hpi, [
    ["ES", 2025, 1, 160.5],
    ["CA13", 2025, 1, 180.25],
  ]),
];

export const seed = async (db: Db) => {
  await db.collection("geodata").insertMany(geoFixtures.map((g) => ({ ...g })));
  await db.collection("geodata").createIndex({ geometry: "2dsphere" });
  await db.collection("price_series").insertMany(priceFixtures.map((p) => ({ ...p })));
};
