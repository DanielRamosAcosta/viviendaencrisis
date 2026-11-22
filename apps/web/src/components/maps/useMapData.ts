"use client";

import { useEffect, useMemo, useState } from "react";
import type { Snapshot, Tension } from "@viviendaencrisis/shared";
import { classIndex, quantileBreaks, scaleStep, type ClassRange } from "@/lib/maps/classify";
import { fetchSnapshot, fetchTension, loadFeatures } from "@/lib/maps/data";
import {
  joinSnapshot,
  splitCanary,
  type MapLevel,
  type ZoneCollection,
  type ZoneDatum,
} from "@/lib/maps/geometry";
import type { MapMetric } from "@/lib/maps/indicators";
import { joinTension, statusOf, TENSION_FILL, type TensionRow } from "@/lib/maps/tension";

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

type Values = { kind: "snapshot"; snapshot: Snapshot } | { kind: "tension"; tension: Tension };

const loadValues = (
  metric: MapMetric,
  level: MapLevel,
  parent: string | null,
  signal: AbortSignal,
): Promise<Values> =>
  metric.kind === "tension"
    ? fetchTension(level, parent, signal).then((tension) => ({ kind: "tension", tension }))
    : fetchSnapshot(metric, level, parent, signal).then((snapshot) => ({
        kind: "snapshot",
        snapshot,
      }));

/** Quantile metrics: rows, ranges and a `--scale-N` / `--no-data` fill per zone. */
function classify(features: ZoneCollection, snapshot: Snapshot | null) {
  const rows = joinSnapshot(features, snapshot?.items ?? []);
  const ranges = quantileBreaks(rows.flatMap((r) => (r.value == null ? [] : [r.value])));
  const fills = new Map(
    rows.map((r) => {
      const step = scaleStep(classIndex(r.value, ranges), ranges.length);
      return [r.code, step < 0 ? "--no-data" : `--scale-${step}`];
    }),
  );
  return { rows, ranges, fills };
}

export interface MapData {
  rows: ZoneDatum[];
  tensionRows: TensionRow[];
  tension: Tension | null;
  ranges: ClassRange[];
  /** CSS custom property name of each zone's fill */
  fills: Map<string, string>;
  ranks: { map: Map<string, number>; total: number };
  split: { main: ZoneCollection; canary: ZoneCollection };
  snapshot: Snapshot | null;
  loading: boolean;
  failed: boolean;
}

/**
 * Geometry + values for the current view, joined and classified: rows for the table, a fill per zone for
 * the map, quantile ranges (or tension rows) for the legend and value ranks.
 */
export function useMapData(
  metric: MapMetric,
  level: MapLevel,
  parent: string | null,
  retry: number,
): MapData {
  const geoKey = `${level}:${parent ?? ""}`;
  const geo = useKeyedLoad(geoKey, () => loadFeatures(level, parent), retry);
  const values = useKeyedLoad(
    `${metric.id}:${geoKey}`,
    (signal) => loadValues(metric, level, parent, signal),
    retry,
  );

  const features = geo?.data ?? EMPTY;
  const snapshot = values?.data?.kind === "snapshot" ? values.data.snapshot : null;
  const tension = values?.data?.kind === "tension" ? values.data.tension : null;

  const quantile = useMemo(() => classify(features, snapshot), [features, snapshot]);
  const tensionRows = useMemo(
    () => (tension ? joinTension(features, tension.items) : []),
    [features, tension],
  );
  const fills = useMemo(
    () =>
      metric.kind === "tension"
        ? new Map(tensionRows.map((r) => [r.code, TENSION_FILL[statusOf(r)]]))
        : quantile.fills,
    [metric.kind, tensionRows, quantile.fills],
  );
  const ranks = useMemo(() => {
    const ranked = quantile.rows
      .filter((r) => r.value != null)
      .sort((a, b) => (b.value ?? 0) - (a.value ?? 0));
    return { map: new Map(ranked.map((r, i) => [r.code, i + 1])), total: ranked.length };
  }, [quantile.rows]);
  const split = useMemo(
    () => (parent ? { main: features, canary: EMPTY } : splitCanary(features)),
    [features, parent],
  );

  return {
    rows: quantile.rows,
    tensionRows,
    tension,
    ranges: quantile.ranges,
    fills,
    ranks,
    split,
    snapshot,
    loading: !geo || !values,
    failed: Boolean(geo?.error) || Boolean(values?.error),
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
