import { cacheLife } from "next/cache";
import { AffordabilitySeries, API_ROUTES, Snapshot, Tension } from "@viviendaencrisis/shared";
import { z } from "zod";
import { api } from "@/lib/api";
import { REGION_CODES, summarizeSeries, type RegionFacts } from "./regionFacts";

export interface RegionData {
  /** Facts for every region that has any data, keyed by code. */
  regions: Record<string, RegionFacts>;
  /** National appraised sale price per m². */
  national: RegionFacts["sale"];
}

const TIMEOUT_MS = 6000;
const signal = () => AbortSignal.timeout(TIMEOUT_MS);
const settle = <T>(p: Promise<T>) => p.catch(() => null);
/** The series endpoint accepts at most five zones per call. */
const SERIES_BATCH = 5;

async function fetchRegionData(): Promise<RegionData> {
  const batches: string[][] = [];
  for (let i = 0; i < REGION_CODES.length; i += SERIES_BATCH)
    batches.push(REGION_CODES.slice(i, i + SERIES_BATCH));

  const [saleRegions, saleCountry, tension, ...seriesBatches] = await Promise.all([
    settle(
      api(API_ROUTES.pricesSnapshot, Snapshot, {
        query: { level: "region", indicator: "sale", unit: "eur_m2" },
        signal: signal(),
      }),
    ),
    settle(
      api(API_ROUTES.pricesSnapshot, Snapshot, {
        query: { level: "country", indicator: "sale", unit: "eur_m2" },
        signal: signal(),
      }),
    ),
    settle(
      api(API_ROUTES.pricesTension, Tension, { query: { level: "region" }, signal: signal() }),
    ),
    ...batches.map((geo) =>
      settle(
        api(API_ROUTES.pricesAffordabilitySeries, z.array(AffordabilitySeries), {
          query: { geo },
          signal: signal(),
        }),
      ),
    ),
  ]);

  const series = new Map(seriesBatches.flatMap((b) => b ?? []).map((s) => [s.geoCode, s]));
  const sales = new Map(saleRegions?.items.map((i) => [i.geoCode, i]));
  const tensions = new Map(tension?.items.map((i) => [i.geoCode, i.status]));

  const regions: Record<string, RegionFacts> = {};
  for (const code of REGION_CODES) {
    const s = sales.get(code);
    const facts: RegionFacts = {
      code,
      ...summarizeSeries(series.get(code)),
      sale: s ? { value: s.value, yoyPct: s.yoyPct, year: s.year, period: s.period } : null,
      tension: tensions.get(code) ?? null,
    };
    if (facts.growth || facts.effort || facts.sale || facts.tension) regions[code] = facts;
  }
  const es = saleCountry?.items[0];
  return {
    regions,
    national: es ? { value: es.value, yoyPct: es.yoyPct, year: es.year, period: es.period } : null,
  };
}

/** Per-region figures for the "¿Dónde vives?" poster. Cached for hours; partial results only briefly. */
export async function getRegionData(): Promise<RegionData> {
  "use cache";
  const data = await fetchRegionData();
  const complete =
    data.national !== null && Object.keys(data.regions).length === REGION_CODES.length;
  if (complete) cacheLife("hours");
  else cacheLife("seconds");
  return data;
}
