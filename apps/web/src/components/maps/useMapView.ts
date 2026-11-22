"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import type { MapLevel } from "@/lib/maps/geometry";
import { defaultMetricFor, isMapLevel, metricById, type MapMetric } from "@/lib/maps/indicators";
import { resolveLevel, viewQuery } from "@/lib/maps/view";

const PROVINCE_RE = /^\d{2}$/;

/**
 * Map view state (metric, level, drill-down province, selected zone), initialized from and mirrored to
 * the URL. Until the user picks a metric (or the URL names one), reaching the municipality level switches
 * to rent €/m², the indicator with municipal coverage.
 */
export function useMapView() {
  const params = useSearchParams();
  const [level, setLevel] = useState<MapLevel>(() => {
    const l = params.get("level");
    return isMapLevel(l) ? l : "province";
  });
  const [parent, setParent] = useState<string | null>(() => {
    const p = params.get("parent");
    return p && PROVINCE_RE.test(p) ? p : null;
  });
  const [metricExplicit, setMetricExplicit] = useState(() => params.has("metric"));
  const [metricId, setMetricId] = useState<MapMetric["id"]>(() => {
    if (params.has("metric")) return metricById(params.get("metric")).id;
    return defaultMetricFor(parent ? "municipality" : level);
  });
  const [selected, setSelected] = useState<string | null>(() => params.get("zone"));

  const metric = metricById(metricId);
  const effectiveLevel = resolveLevel(parent, metric, level);

  // Keep the view shareable without triggering a server navigation.
  useEffect(() => {
    window.history.replaceState(
      null,
      "",
      viewQuery({ metric: metric.id, level: effectiveLevel, parent, zone: selected }),
    );
  }, [metric.id, effectiveLevel, parent, selected]);

  const applyDefaultMetric = (next: MapLevel) => {
    if (!metricExplicit) setMetricId(defaultMetricFor(next));
  };

  const selectMetric = (id: string) => {
    setMetricId(metricById(id).id);
    setMetricExplicit(true);
    setSelected(null);
  };
  const changeLevel = (next: MapLevel) => {
    setLevel(next);
    setParent(null);
    setSelected(null);
    applyDefaultMetric(next);
  };
  const drill = (province: string) => {
    setParent(province);
    setSelected((s) => (s?.length === 5 ? s : null));
    applyDefaultMetric("municipality");
  };
  const leaveDrill = () => {
    setSelected(parent);
    setParent(null);
    setLevel("province");
    applyDefaultMetric("province");
  };
  const toggleZone = useCallback(
    (code: string) => setSelected((s) => (s === code ? null : code)),
    [],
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
    clearZone: () => setSelected(null),
  };
}
