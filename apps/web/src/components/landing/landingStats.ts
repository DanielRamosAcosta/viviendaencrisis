import { cacheLife } from "next/cache";
import {
  AffordabilityItem,
  API_ROUTES,
  Snapshot,
  type SnapshotItem,
} from "@viviendaencrisis/shared";
import { z } from "zod";
import { api } from "@/lib/api";

export interface LandingStats {
  sale: SnapshotItem | null;
  hpi: SnapshotItem | null;
  /** Region with the highest median rent (€/month). */
  rentTop: SnapshotItem | null;
  /** National purchase effort (years of income for 80 m²). */
  affordabilityEs: AffordabilityItem | null;
  /** Region with the highest rent effort (% of income). */
  rentEffortTop: AffordabilityItem | null;
  /** Region with the highest purchase effort (years). */
  saleEffortTop: AffordabilityItem | null;
}

const TIMEOUT_MS = 6000;
const signal = () => AbortSignal.timeout(TIMEOUT_MS);
const settle = <T>(p: Promise<T>) => p.catch(() => null);
const maxBy = <T>(items: T[], pick: (i: T) => number | null) =>
  items.reduce<T | null>((best, i) => {
    const v = pick(i);
    return v != null && (best === null || v > (pick(best) ?? -Infinity)) ? i : best;
  }, null);

async function fetchLandingStats(): Promise<LandingStats> {
  const [sale, hpi, rent, affEs, affRegions] = await Promise.all([
    settle(
      api(API_ROUTES.pricesSnapshot, Snapshot, {
        query: { level: "country", indicator: "sale", unit: "eur_m2" },
        signal: signal(),
      }),
    ),
    settle(
      api(API_ROUTES.pricesSnapshot, Snapshot, {
        query: { level: "country", indicator: "hpi", unit: "index" },
        signal: signal(),
      }),
    ),
    settle(
      api(API_ROUTES.pricesSnapshot, Snapshot, {
        query: { level: "region", indicator: "rent", unit: "eur_month" },
        signal: signal(),
      }),
    ),
    settle(
      api(API_ROUTES.pricesAffordability, z.array(AffordabilityItem), {
        query: { level: "country" },
        signal: signal(),
      }),
    ),
    settle(
      api(API_ROUTES.pricesAffordability, z.array(AffordabilityItem), {
        query: { level: "region" },
        signal: signal(),
      }),
    ),
  ]);
  return {
    sale: sale?.items[0] ?? null,
    hpi: hpi?.items[0] ?? null,
    rentTop: rent ? maxBy(rent.items, (i) => i.value) : null,
    affordabilityEs: affEs?.[0] ?? null,
    rentEffortTop: affRegions ? maxBy(affRegions, (i) => i.rentEffortPct) : null,
    saleEffortTop: affRegions ? maxBy(affRegions, (i) => i.saleEffortYears) : null,
  };
}

/**
 * Headline figures for the landing page. Cached for hours; when the API is unreachable (e.g. at build
 * time) the partial result is cached only briefly so the next request retries.
 */
export async function getLandingStats(): Promise<LandingStats> {
  "use cache";
  const stats = await fetchLandingStats();
  const complete = Object.values(stats).every((v) => v !== null);
  if (complete) cacheLife("hours");
  else cacheLife("seconds");
  return stats;
}
