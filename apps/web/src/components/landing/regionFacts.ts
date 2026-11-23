import type { AffordabilitySeries, TensionStatus } from "@viviendaencrisis/shared";

/** The 17 autonomous communities plus Ceuta and Melilla (INE codes CA01–CA19). */
export const REGION_CODES = Array.from(
  { length: 19 },
  (_, i) => `CA${String(i + 1).padStart(2, "0")}`,
) as readonly string[];

export const isRegionCode = (v: unknown): v is string =>
  typeof v === "string" && REGION_CODES.includes(v);

/** Everything the landing needs to speak about one region, already reduced to plain numbers. */
export interface RegionFacts {
  code: string;
  /** Rent vs household income growth since the first common year (indices base 100). */
  growth: { baseYear: number; year: number; rentPct: number; incomePct: number } | null;
  /** Share of the average household income a median rent takes, latest year. */
  effort: { pct: number; year: number } | null;
  /** Latest appraised sale price per m² and its year-on-year change. */
  sale: { value: number; yoyPct: number | null; year: number; period: number } | null;
  tension: TensionStatus | null;
}

const round1 = (n: number) => Math.round(n * 10) / 10;

/** Reduces an affordability series to the growth since its base year and the latest rent effort. */
export function summarizeSeries(
  series: AffordabilitySeries | undefined,
): Pick<RegionFacts, "growth" | "effort"> {
  if (!series) return { growth: null, effort: null };
  const withIndices = series.points.filter(
    (p) => p.rentIndex != null && p.incomeIndex != null && p.year >= (series.baseYear ?? Infinity),
  );
  const last = withIndices.at(-1);
  const growth =
    series.baseYear != null && last && last.year > series.baseYear
      ? {
          baseYear: series.baseYear,
          year: last.year,
          rentPct: round1(last.rentIndex! - 100),
          incomePct: round1(last.incomeIndex! - 100),
        }
      : null;
  const effortPoint = series.points.filter((p) => p.rentEffortPct != null).at(-1);
  const effort = effortPoint ? { pct: effortPoint.rentEffortPct!, year: effortPoint.year } : null;
  return { growth, effort };
}

/** Rent and income closer than this (percentage points) are reported as growing at the same pace. */
const EVEN_MARGIN_PP = 1;
/** Rent effort above which the 30 % rule of thumb (and Ley 12/2023) considers housing a burden. */
const EFFORT_BURDEN_PCT = 30;

/**
 * One poster statement: a big figure plus a sentence. `key` names a message in `landing.region.statements`,
 * `values` are its ICU arguments (already rounded, formatted at render time).
 */
export type Statement =
  | {
      kind: "growth";
      key: "rentAhead" | "incomeAhead" | "even" | "rentFell";
      figure: number;
      values: { rent: number; income: number; base: number; year: number };
    }
  | {
      kind: "effort";
      key: "effortBurden" | "effort";
      figure: number;
      values: { pct: number; year: number };
    }
  | {
      kind: "sale";
      key: "saleUp" | "saleDown" | "saleFlat";
      figure: number;
      values: { value: number; yoy: number };
    }
  | { kind: "tension"; key: "tensionYes" | "tensionNo"; values: { reason: string } };

type GrowthKey = Extract<Statement, { kind: "growth" }>["key"];
type SaleKey = Extract<Statement, { kind: "sale" }>["key"];

function growthKey(rent: number, income: number): GrowthKey {
  if (rent <= 0) return "rentFell";
  if (Math.abs(rent - income) < EVEN_MARGIN_PP) return "even";
  return rent > income ? "rentAhead" : "incomeAhead";
}

function saleKey(yoy: number): SaleKey {
  if (yoy > 0) return "saleUp";
  if (yoy < 0) return "saleDown";
  return "saleFlat";
}

function growthStatement(growth: NonNullable<RegionFacts["growth"]>): Statement {
  const { rentPct: rent, incomePct: income, baseYear: base, year } = growth;
  return {
    kind: "growth",
    key: growthKey(rent, income),
    figure: rent,
    values: { rent: Math.abs(rent), income, base, year },
  };
}

function effortStatement(effort: NonNullable<RegionFacts["effort"]>): Statement {
  const pct = round1(effort.pct);
  return {
    kind: "effort",
    key: pct > EFFORT_BURDEN_PCT ? "effortBurden" : "effort",
    figure: pct,
    values: { pct, year: effort.year },
  };
}

function saleStatement(sale: NonNullable<RegionFacts["sale"]>): Statement {
  const yoy = sale.yoyPct == null ? 0 : round1(sale.yoyPct);
  const value = Math.round(sale.value);
  return { kind: "sale", key: saleKey(yoy), figure: value, values: { value, yoy: Math.abs(yoy) } };
}

/**
 * Turns the facts of a region into honest agitprop statements: the wording follows the sign of each
 * number (if income grew more than rent, it says so). Statements without data are left out.
 */
export function buildStatements({ growth, effort, sale, tension }: RegionFacts): Statement[] {
  const out: Statement[] = [];
  if (growth) out.push(growthStatement(growth));
  if (effort) out.push(effortStatement(effort));
  if (sale) out.push(saleStatement(sale));
  if (tension && tension !== "no_data")
    out.push({
      kind: "tension",
      key: tension === "none" ? "tensionNo" : "tensionYes",
      values: { reason: tension },
    });
  return out;
}

/** The region whose sale price rose the most in a year: the default "most striking" example. */
export function mostStriking(facts: RegionFacts[]): RegionFacts | null {
  return facts.reduce<RegionFacts | null>((best, f) => {
    const v = f.sale?.yoyPct;
    return v != null && (best?.sale?.yoyPct == null || v > best.sale.yoyPct) ? f : best;
  }, null);
}
