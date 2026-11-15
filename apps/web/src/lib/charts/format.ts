import type { Unit } from "@viviendaencrisis/shared";

const nf = (min: number, max: number) =>
  new Intl.NumberFormat("es-ES", {
    minimumFractionDigits: min,
    maximumFractionDigits: max,
    useGrouping: true,
  });
const int = nf(0, 0);
const one = nf(1, 1);
const two = nf(2, 2);

/**
 * Number part of a value in es-ES, with decimals suited to its unit
 * (rent per m² needs cents, sale per m² does not). The unit suffix comes from `charts.units.*`.
 */
export function formatUnitValue(
  v: number | null | undefined,
  unit: Unit | "pct" | "years",
): string {
  if (v == null || Number.isNaN(v)) return "—";
  switch (unit) {
    case "eur_m2":
      return Math.abs(v) < 100 ? two.format(v) : int.format(v);
    case "index":
    case "pct":
    case "years":
      return one.format(v);
    default:
      return int.format(v);
  }
}

const compact = new Intl.NumberFormat("es-ES", { notation: "compact", maximumFractionDigits: 1 });

/** Compact axis ticks (es-ES compact notation for large values), keeps small values as-is. */
export function formatAxisTick(v: number): string {
  if (Math.abs(v) >= 10_000) return compact.format(v);
  return Math.abs(v) < 100 && !Number.isInteger(v) ? one.format(v) : int.format(v);
}

/** Signed percentage: +3,2 % / −1,0 % (true minus sign). */
export function formatSignedPct(v: number | null | undefined): string {
  if (v == null) return "—";
  let sign = "";
  if (v > 0) sign = "+";
  else if (v < 0) sign = "−";
  return `${sign}${one.format(Math.abs(v))} %`;
}
