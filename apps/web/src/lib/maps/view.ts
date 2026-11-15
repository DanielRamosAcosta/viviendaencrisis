import { provinceOf, type MapLevel } from "./geometry";
import type { MapMetric } from "./indicators";

/** Level actually shown: municipalities when drilled into a province, else the chosen level if the metric has it. */
export function resolveLevel(parent: string | null, metric: MapMetric, level: MapLevel): MapLevel {
  if (parent) return "municipality";
  return metric.levels.includes(level) ? level : metric.levels[0];
}

/** Province to drill into from the selected zone (a province itself, or a municipality's province). */
export function drillTargetFor(
  parent: string | null,
  level: MapLevel,
  selected: string | null,
): string | null {
  if (parent || !selected) return null;
  if (level === "province") return selected;
  if (level === "municipality") return provinceOf(selected);
  return null;
}

/** Shareable query string for the current map view. */
export function viewQuery(view: {
  metric: string;
  level: MapLevel;
  parent: string | null;
  zone: string | null;
}): string {
  const q = new URLSearchParams({ metric: view.metric, level: view.level });
  if (view.parent) q.set("parent", view.parent);
  if (view.zone) q.set("zone", view.zone);
  return `?${q.toString()}`;
}
