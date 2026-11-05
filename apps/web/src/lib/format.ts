const nf0 = new Intl.NumberFormat("es-ES", { maximumFractionDigits: 0 });
const nf1 = new Intl.NumberFormat("es-ES", { maximumFractionDigits: 1, minimumFractionDigits: 1 });

export const formatNumber = (v: number | null | undefined, decimals = 0) =>
  v == null ? "—" : decimals === 0 ? nf0.format(v) : nf1.format(v);

export const formatEuro = (v: number | null | undefined, unit?: string) =>
  v == null ? "—" : `${nf0.format(v)} €${unit ? unit.replace("€", "") : ""}`;

export const formatPct = (v: number | null | undefined) => (v == null ? "—" : `${v > 0 ? "+" : ""}${nf1.format(v)} %`);
