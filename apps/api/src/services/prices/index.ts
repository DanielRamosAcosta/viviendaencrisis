import type { Filter } from "mongodb";
import {
  GeoLevel,
  periodLabel,
  type AffordabilityItem,
  type AffordabilityQuery,
  type AffordabilitySeries,
  type AffordabilitySeriesQuery,
  type PricesMeta,
  type Series,
  type SeriesQuery,
  type Snapshot,
  type SnapshotQuery,
  type Tension,
  type TensionQuery,
} from "@viviendaencrisis/shared";
import { geodata, priceSeries, type GeoDoc, type PriceDoc } from "../../db/collections";
import { ApiException, notFound } from "../../lib/errors";
import { zoneNames } from "../geo";
import {
  affordabilityFor,
  affordabilityPoints,
  latestRentEffort,
  tensionFor,
  toCsv,
  yoyPct,
  type YearInputs,
} from "./calc";

const zoneFilter = (level: GeoLevel, parent?: string): Filter<GeoDoc> =>
  parent ? { level, parentCode: parent } : { level };

/** Level derived from the territorial code shape (see GeoCode), so meta needs no join with geodata. */
const levelOfCode = {
  $switch: {
    branches: [
      { case: { $eq: ["$geoCode", "ES"] }, then: "country" },
      { case: { $eq: [{ $substrCP: ["$geoCode", 0, 2] }, "CA"] }, then: "region" },
      { case: { $eq: [{ $strLenCP: "$geoCode" }, 2] }, then: "province" },
    ],
    default: "municipality",
  },
};

export const getMeta = async (): Promise<PricesMeta> => {
  const keys = ["indicator", "unit", "periodicity", "source", "dataset"] as const;
  const rows = await priceSeries()
    .aggregate<{
      _id: Omit<PricesMeta["indicators"][number], "levels" | "minYear" | "maxYear">;
      levels: GeoLevel[];
      minYear: number;
      maxYear: number;
    }>([
      {
        $group: {
          _id: { ...Object.fromEntries(keys.map((k) => [k, `$${k}`])), level: levelOfCode },
          minYear: { $min: "$year" },
          maxYear: { $max: "$year" },
        },
      },
      {
        $group: {
          _id: Object.fromEntries(keys.map((k) => [k, `$_id.${k}`])),
          levels: { $addToSet: "$_id.level" },
          minYear: { $min: "$minYear" },
          maxYear: { $max: "$maxYear" },
        },
      },
      { $sort: { "_id.indicator": 1, "_id.unit": 1, "_id.dataset": 1 } },
    ])
    .toArray();
  const order = GeoLevel.options;
  return {
    indicators: rows.map(({ _id, levels, minYear, maxYear }) => ({
      ..._id,
      levels: levels.sort((a, b) => order.indexOf(a) - order.indexOf(b)),
      minYear,
      maxYear,
    })),
  };
};

/** One Series per zone + unit + dataset, zones in request order, points chronological. */
export const getSeries = async ({
  geo,
  indicator,
  unit,
  periodicity,
  from,
  to,
}: SeriesQuery): Promise<Series[]> => {
  const filter: Filter<PriceDoc> = { geoCode: { $in: geo }, indicator };
  if (unit) filter.unit = unit;
  if (periodicity) filter.periodicity = periodicity;
  if (from !== undefined || to !== undefined) {
    filter.year = {
      ...(from !== undefined && { $gte: from }),
      ...(to !== undefined && { $lte: to }),
    };
  }
  const [observations, names] = await Promise.all([
    priceSeries()
      .find(filter, { projection: { _id: 0 }, sort: { year: 1, period: 1 } })
      .toArray(),
    zoneNames({ code: { $in: geo } }),
  ]);
  const series = new Map<string, Series>();
  for (const o of observations) {
    const key = `${o.geoCode}|${o.unit}|${o.dataset}`;
    let s = series.get(key);
    if (!s) {
      const { geoCode, indicator, unit, periodicity, source, dataset } = o;
      s = {
        geoCode,
        name: names.get(geoCode) ?? geoCode,
        indicator,
        unit,
        periodicity,
        source,
        dataset,
        points: [],
      };
      series.set(key, s);
    }
    s.points.push({
      year: o.year,
      period: o.period,
      label: periodLabel(o.year, o.period),
      value: o.value,
    });
  }
  return [...series.values()].sort(
    (a, b) =>
      geo.indexOf(a.geoCode) - geo.indexOf(b.geoCode) ||
      a.unit.localeCompare(b.unit) ||
      a.dataset.localeCompare(b.dataset),
  );
};

const CSV_HEADER = [
  "geo_code",
  "name",
  "indicator",
  "unit",
  "periodicity",
  "year",
  "period",
  "label",
  "value",
  "source",
  "dataset",
];

export const seriesCsv = (series: Series[]) =>
  toCsv([
    CSV_HEADER,
    ...series.flatMap((s) =>
      s.points.map((p) => [
        s.geoCode,
        s.name,
        s.indicator,
        s.unit,
        s.periodicity,
        p.year,
        p.period,
        p.label,
        p.value,
        s.source,
        s.dataset,
      ]),
    ),
  ]);

/** Values of one shared period (the latest of the level unless given) for every zone of the level. */
export const getSnapshot = async ({
  level,
  indicator,
  unit,
  parent,
  year,
  period,
}: SnapshotQuery): Promise<Snapshot> => {
  const names = await zoneNames(zoneFilter(level, parent));
  const base: Filter<PriceDoc> = { indicator, unit, geoCode: { $in: [...names.keys()] } };
  const latest = await priceSeries().findOne(
    { ...base, ...(year !== undefined && { year }), ...(period !== undefined && { period }) },
    { projection: { _id: 0, year: 1, period: 1 }, sort: { year: -1, period: -1 } },
  );
  if (!latest) throw notFound("Data for this level and indicator");
  const observations = await priceSeries()
    .find(
      { ...base, period: latest.period, year: { $in: [latest.year, latest.year - 1] } },
      { projection: { _id: 0, geoCode: 1, year: 1, value: 1 }, sort: { geoCode: 1 } },
    )
    .toArray();
  const previous = new Map(
    observations.filter((o) => o.year !== latest.year).map((o) => [o.geoCode, o.value]),
  );
  return {
    level,
    indicator,
    unit,
    year: latest.year,
    period: latest.period,
    items: observations
      .filter((o) => o.year === latest.year)
      .map((o) => ({
        geoCode: o.geoCode,
        name: names.get(o.geoCode)!,
        value: o.value,
        year: latest.year,
        period: latest.period,
        yoyPct: yoyPct(o.value, previous.get(o.geoCode)),
      })),
  };
};

const AFFORDABILITY_INPUTS = {
  rent: { indicator: "rent", unit: "eur_month" },
  sale: { indicator: "sale", unit: "eur_m2" },
  income: { indicator: "household_income", unit: "eur_year" },
} as const;
const inputOf = Object.fromEntries(
  Object.entries(AFFORDABILITY_INPUTS).map(([k, v]) => [v.indicator, k]),
) as Record<string, keyof YearInputs>;

const levelNotSupported = () =>
  new ApiException(
    400,
    "level_not_supported",
    "Household income is not published at municipality level",
  );

/** Rent €/month, sale €/m² (yearly average of the quarters) and household income per zone and year. */
const yearlyInputs = async (geoCodes: string[], year?: number) => {
  const rows = await priceSeries()
    .aggregate<{ _id: { geoCode: string; indicator: string; year: number }; value: number }>([
      {
        $match: {
          geoCode: { $in: geoCodes },
          $or: Object.values(AFFORDABILITY_INPUTS),
          ...(year !== undefined && { year }),
        },
      },
      {
        $group: {
          _id: { geoCode: "$geoCode", indicator: "$indicator", year: "$year" },
          value: { $avg: "$value" },
        },
      },
    ])
    .toArray();
  const byZone = new Map<string, Map<number, YearInputs>>();
  for (const { _id, value } of rows) {
    const years = byZone.get(_id.geoCode) ?? new Map<number, YearInputs>();
    byZone.set(_id.geoCode, years);
    const inputs = years.get(_id.year) ?? {};
    years.set(_id.year, inputs);
    inputs[inputOf[_id.indicator]] = Math.round(value * 100) / 100;
  }
  return byZone;
};

export const getAffordability = async ({
  level,
  parent,
  year,
}: AffordabilityQuery): Promise<AffordabilityItem[]> => {
  if (level === "municipality") throw levelNotSupported();
  const names = await zoneNames(zoneFilter(level, parent));
  const byZone = await yearlyInputs([...names.keys()], year);
  return [...byZone.keys()].sort().flatMap((geoCode) => {
    const item = affordabilityFor(byZone.get(geoCode)!, year);
    return item ? [{ geoCode, name: names.get(geoCode)!, ...item }] : [];
  });
};

/** Yearly affordability and base-100 indices for up to 5 zones, in request order. */
export const getAffordabilitySeries = async ({
  geo,
}: AffordabilitySeriesQuery): Promise<AffordabilitySeries[]> => {
  if (geo.some((code) => /^\d{5}$/.test(code))) throw levelNotSupported();
  const [names, byZone] = await Promise.all([zoneNames({ code: { $in: geo } }), yearlyInputs(geo)]);
  return geo
    .filter((code) => names.has(code))
    .map((geoCode) => ({
      geoCode,
      name: names.get(geoCode)!,
      ...affordabilityPoints(byZone.get(geoCode) ?? new Map<number, YearInputs>()),
    }));
};

const TENSION_YEARS = 5;
const RENT_M2 = { indicator: "rent", unit: "eur_m2", dataset: "serpavi" } as const;

/** Region whose CPI applies to each zone: itself (region), its parent (province), its province's parent. */
const cpiRegionOf = async (level: GeoLevel, codes: string[]) => {
  if (level === "country" || level === "region") return new Map(codes.map((c) => [c, c]));
  const provinces = await geodata()
    .find({ level: "province" }, { projection: { _id: 0, code: 1, parentCode: 1 } })
    .toArray();
  const regionOf = new Map(provinces.map((p) => [p.code, p.parentCode ?? "ES"]));
  return new Map(
    codes.map((c) => [c, regionOf.get(level === "province" ? c : c.slice(0, 2)) ?? "ES"]),
  );
};

/** Value per geoCode and year. */
const valuesByZoneYear = async (filter: Filter<PriceDoc>) => {
  const out = new Map<string, Map<number, number>>();
  const rows = await priceSeries()
    .find(filter, { projection: { _id: 0, geoCode: 1, year: 1, value: 1 } })
    .toArray();
  for (const r of rows) {
    const years = out.get(r.geoCode) ?? new Map<number, number>();
    out.set(r.geoCode, years);
    years.set(r.year, r.value);
  }
  return out;
};

/** Ley 12/2023 approximation per zone of a level (criteria and caveats: see TensionItem). */
export const getTension = async ({ level, parent, toYear }: TensionQuery): Promise<Tension> => {
  const names = await zoneNames(zoneFilter(level, parent));
  const codes = [...names.keys()];
  const latest = await priceSeries().findOne(
    { ...RENT_M2, geoCode: { $in: codes }, ...(toYear !== undefined && { year: toYear }) },
    { projection: { _id: 0, year: 1 }, sort: { year: -1 } },
  );
  if (!latest) throw notFound("Rent data for this level");
  const to = latest.year;
  const from = to - TENSION_YEARS;
  const regionOf = await cpiRegionOf(level, codes);
  const [rent, cpi, effortInputs] = await Promise.all([
    valuesByZoneYear({ ...RENT_M2, geoCode: { $in: codes }, year: { $in: [from, to] } }),
    valuesByZoneYear({
      indicator: "cpi",
      geoCode: { $in: ["ES", ...new Set(regionOf.values())] },
      year: { $in: [from, to] },
    }),
    level === "municipality" ? new Map<string, Map<number, YearInputs>>() : yearlyInputs(codes),
  ]);
  const items = codes
    .filter((code) => rent.has(code) || effortInputs.has(code))
    .sort((a, b) => a.localeCompare(b))
    .map((geoCode) => {
      const zoneCpi = cpi.get(regionOf.get(geoCode)!) ?? cpi.get("ES");
      const effort = effortInputs.get(geoCode);
      return {
        geoCode,
        name: names.get(geoCode)!,
        ...tensionFor({
          rentFrom: rent.get(geoCode)?.get(from),
          rentTo: rent.get(geoCode)?.get(to),
          cpiFrom: zoneCpi?.get(from),
          cpiTo: zoneCpi?.get(to),
          rentEffortPct: effort ? latestRentEffort(effort, to) : null,
        }),
      };
    });
  return { level, fromYear: from, toYear: to, items };
};
