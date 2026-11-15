import type { Indicator, Unit } from "@viviendaencrisis/shared";
import type { MapLevel } from "./geometry";

/** A map metric: an indicator in a unit, with the levels its source publishes. `id` is used in URLs and messages. */
export interface MapMetric {
  id: "sale_eur_m2" | "rent_eur_m2" | "rent_eur_month" | "hpi_index";
  indicator: Indicator;
  unit: Unit;
  levels: MapLevel[];
  decimals: number;
}

export const MAP_METRICS: MapMetric[] = [
  {
    id: "sale_eur_m2",
    indicator: "sale",
    unit: "eur_m2",
    levels: ["region", "province", "municipality"],
    decimals: 0,
  },
  {
    id: "rent_eur_m2",
    indicator: "rent",
    unit: "eur_m2",
    levels: ["region", "province", "municipality"],
    decimals: 1,
  },
  {
    id: "rent_eur_month",
    indicator: "rent",
    unit: "eur_month",
    levels: ["region", "province", "municipality"],
    decimals: 0,
  },
  { id: "hpi_index", indicator: "hpi", unit: "index", levels: ["region"], decimals: 1 },
];

const DEFAULT_METRIC = MAP_METRICS[0];
export const MAP_LEVELS: MapLevel[] = ["region", "province", "municipality"];

export const metricById = (id: string | null | undefined): MapMetric =>
  MAP_METRICS.find((m) => m.id === id) ?? DEFAULT_METRIC;

export const isMapLevel = (v: string | null | undefined): v is MapLevel =>
  MAP_LEVELS.includes(v as MapLevel);

const nf = (decimals: number) =>
  new Intl.NumberFormat("es-ES", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
    // es-ES skips grouping for 4-digit numbers by default ("4090"); prices read better as "4.090".
    useGrouping: "always",
  });

/** Formats a metric value without unit (the unit label lives in messages: `maps.units.<unit>`). */
export const formatValue = (value: number | null | undefined, metric: MapMetric): string =>
  value == null || !Number.isFinite(value) ? "—" : nf(metric.decimals).format(value);

/** Compact range label for the legend, e.g. "1.250 – 1.890". */
export const formatRange = (min: number, max: number, metric: MapMetric): string =>
  min === max
    ? nf(metric.decimals).format(min)
    : `${nf(metric.decimals).format(min)} – ${nf(metric.decimals).format(max)}`;
