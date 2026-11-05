import type { Indicator, Unit } from "./schemas/prices";

export const INDICATOR_LABELS: Record<Indicator, string> = {
  alquiler: "Alquiler",
  compraventa: "Compraventa",
  renta_hogar: "Renta media por hogar",
  ipv: "Índice de Precios de Vivienda",
};

export const UNIT_LABELS: Record<Unit, string> = {
  eur_mes: "€/mes",
  eur_m2: "€/m²",
  eur_anio: "€/año",
  indice: "Índice",
};

/** "2024-T3" for quarterly, "2024" for annual (period 0). */
export const periodLabel = (year: number, period: number): string =>
  period === 0 ? String(year) : `${year}-T${period}`;
