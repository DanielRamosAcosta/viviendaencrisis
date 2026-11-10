const nf0 = new Intl.NumberFormat("es-ES", { maximumFractionDigits: 0 });
const nf1 = new Intl.NumberFormat("es-ES", { maximumFractionDigits: 1, minimumFractionDigits: 1 });

const EMPTY = "—";

export const formatNumber = (v: number | null | undefined, decimals = 0) => {
  if (v == null) return EMPTY;
  return decimals === 0 ? nf0.format(v) : nf1.format(v);
};

export const formatEuro = (v: number | null | undefined, unit?: string) => {
  if (v == null) return EMPTY;
  return `${nf0.format(v)} €${unit ? unit.replace("€", "") : ""}`;
};

export const formatPct = (v: number | null | undefined) => {
  if (v == null) return EMPTY;
  return `${v > 0 ? "+" : ""}${nf1.format(v)} %`;
};
