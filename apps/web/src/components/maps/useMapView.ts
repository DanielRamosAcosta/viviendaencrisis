"use client";

import { useQueryStates } from "nuqs";
import { useCallback } from "react";
import type { MapLevel } from "@/lib/maps/geometry";
import { defaultMetricFor, metricById } from "@/lib/maps/indicators";
import { resolveLevel } from "@/lib/maps/view";
import { mapParams } from "@/lib/search-params";

/**
 * Map view state (metric, level, drill-down province, selected zone), kept in the URL so the view can be
 * shared (shallow updates: no server round trip). Until the user picks a metric (or the URL names one), it
 * follows the level: municipalities get rent €/m², the indicator with municipal coverage.
 */
export function useMapView() {
  const [params, setParams] = useQueryStates(mapParams);
  const { level, parent, zone: selected } = params;

  const metric = metricById(params.metric ?? defaultMetricFor(parent ? "municipality" : level));
  const effectiveLevel = resolveLevel(parent, metric, level);

  const selectMetric = (id: string) => void setParams({ metric: metricById(id).id, zone: null });
  const changeLevel = (next: MapLevel) => void setParams({ level: next, parent: null, zone: null });
  const drill = (province: string) =>
    void setParams((p) => ({ parent: province, zone: p.zone?.length === 5 ? p.zone : null }));
  const leaveDrill = () =>
    void setParams((p) => ({ zone: p.parent, parent: null, level: "province" }));
  const toggleZone = useCallback(
    (code: string) => void setParams((p) => ({ zone: p.zone === code ? null : code })),
    [setParams],
  );

  return {
    metric,
    level: effectiveLevel,
    parent,
    selected,
    selectMetric,
    changeLevel,
    drill,
    leaveDrill,
    toggleZone,
    clearZone: () => void setParams({ zone: null }),
  };
}
