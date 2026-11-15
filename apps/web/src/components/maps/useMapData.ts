"use client";

import { useEffect, useMemo, useState } from "react";
import type { Snapshot } from "@viviendaencrisis/shared";
import { classIndex, quantileBreaks, scaleStep } from "@/lib/maps/classify";
import { fetchSnapshot, loadFeatures } from "@/lib/maps/data";
import { joinSnapshot, splitCanary, type MapLevel, type ZoneCollection } from "@/lib/maps/geometry";
import type { MapMetric } from "@/lib/maps/indicators";

const EMPTY: ZoneCollection = { type: "FeatureCollection", features: [] };

type Load<T> = { key: string; data: T | null; error: boolean };

/** Runs `load` whenever `key` changes; results of stale keys are ignored. */
function useKeyedLoad<T>(key: string, load: (signal: AbortSignal) => Promise<T>, retry: number) {
  const [state, setState] = useState<Load<T> | null>(null);
  useEffect(() => {
    const ctrl = new AbortController();
    load(ctrl.signal).then(
      (data) => {
        if (!ctrl.signal.aborted) setState({ key, data, error: false });
      },
      () => {
        if (!ctrl.signal.aborted) setState({ key, data: null, error: true });
      },
    );
    return () => ctrl.abort();
    // `load` is derived from `key`; re-running on its identity would refetch every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, retry]);
  return state?.key === key ? state : null;
}

/**
 * Geometry + snapshot for the current view, joined and classified: rows for the table, colour steps for
 * the map, quantile ranges for the legend and value ranks.
 */
export function useMapData(
  metric: MapMetric,
  level: MapLevel,
  parent: string | null,
  retry: number,
) {
  const geoKey = `${level}:${parent ?? ""}`;
  const geo = useKeyedLoad(geoKey, () => loadFeatures(level, parent), retry);
  const snap = useKeyedLoad(
    `${metric.id}:${geoKey}`,
    (signal) => fetchSnapshot(metric, level, parent, signal),
    retry,
  );

  const features = geo?.data ?? EMPTY;
  const snapshot: Snapshot | null = snap?.data ?? null;

  const rows = useMemo(() => joinSnapshot(features, snapshot?.items ?? []), [features, snapshot]);
  const ranges = useMemo(
    () => quantileBreaks(rows.flatMap((r) => (r.value == null ? [] : [r.value]))),
    [rows],
  );
  const steps = useMemo(
    () => new Map(rows.map((r) => [r.code, scaleStep(classIndex(r.value, ranges), ranges.length)])),
    [rows, ranges],
  );
  const ranks = useMemo(() => {
    const ranked = rows
      .filter((r) => r.value != null)
      .sort((a, b) => (b.value ?? 0) - (a.value ?? 0));
    return { map: new Map(ranked.map((r, i) => [r.code, i + 1])), total: ranked.length };
  }, [rows]);
  const split = useMemo(
    () => (parent ? { main: features, canary: EMPTY } : splitCanary(features)),
    [features, parent],
  );

  return {
    rows,
    ranges,
    steps,
    ranks,
    split,
    snapshot,
    loading: !geo || !snap,
    failed: Boolean(geo?.error) || Boolean(snap?.error),
  };
}

/** Name of the province the map is drilled into (from the cached provinces file). */
export function useProvinceName(parent: string | null): string | null {
  const state = useKeyedLoad(
    parent ?? "",
    async () => {
      if (!parent) return null;
      const fc = await loadFeatures("province");
      return fc.features.find((f) => f.properties.code === parent)?.properties.name ?? parent;
    },
    0,
  );
  return parent ? (state?.data ?? parent) : null;
}
