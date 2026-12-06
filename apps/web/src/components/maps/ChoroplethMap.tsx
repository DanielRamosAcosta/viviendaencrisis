"use client";

// Client-only (imported via next/dynamic with ssr:false): Leaflet touches `window` on import.
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect, useMemo, useRef } from "react";
import type { ZoneCollection, ZoneProps } from "@/lib/maps/geometry";
import styles from "./ChoroplethMap.module.css";

/** Tooltip lines for one zone, already translated and formatted by the parent. */
export interface ZoneTooltip {
  name: string;
  value: string;
  yoy?: string;
  /** Extra line, e.g. why a zone has no data */
  note?: string;
}

export interface ChoroplethMapProps {
  main: ZoneCollection;
  /** Canary Islands features, drawn in an inset (empty when drilled into a province). */
  canary: ZoneCollection;
  /** Fill of each zone as a CSS custom property name (e.g. `--scale-3`); absent means no data. */
  fills: ReadonlyMap<string, string>;
  selected: string | null;
  onSelect: (code: string) => void;
  tooltip: (code: string) => ZoneTooltip;
  insetLabel: string;
  attribution: string;
}

const SPAIN_BOUNDS = L.latLngBounds([35.1, -9.6], [43.9, 4.6]);
const CANARY_BOUNDS = L.latLngBounds([27.6, -18.2], [29.45, -13.4]);

/**
 * Resolves design tokens (CSS custom properties) to colours for the canvas, so the map uses exactly the
 * legend's palette. Read from the map container: tokens declared on an ancestor are inherited.
 */
function tokenResolver(el: HTMLElement) {
  const css = getComputedStyle(el);
  const cache = new Map<string, string>();
  return (token: string) => {
    let value = cache.get(token);
    if (value === undefined) {
      value = css.getPropertyValue(token).trim() || "#d9d4ca";
      cache.set(token, value);
    }
    return value;
  };
}

function tooltipNode(t: ZoneTooltip): HTMLElement {
  const root = document.createElement("div");
  const name = document.createElement("strong");
  name.textContent = t.name;
  const value = document.createElement("span");
  value.textContent = t.value;
  root.append(name, document.createElement("br"), value);
  if (t.yoy) {
    const yoy = document.createElement("span");
    yoy.textContent = ` · ${t.yoy}`;
    root.append(yoy);
  }
  if (t.note) {
    const note = document.createElement("small");
    note.textContent = t.note;
    root.append(document.createElement("br"), note);
  }
  return root;
}

interface ZonesMapProps extends Omit<
  ChoroplethMapProps,
  "main" | "canary" | "insetLabel" | "attribution"
> {
  variant: "main" | "inset";
  data: ZoneCollection;
  attribution?: string;
}

const MAP_OPTIONS: Record<
  ZonesMapProps["variant"],
  { bounds: L.LatLngBounds; options: L.MapOptions }
> = {
  main: {
    bounds: SPAIN_BOUNDS,
    options: { zoomSnap: 0.25, minZoom: 4, maxZoom: 12, scrollWheelZoom: false },
  },
  inset: {
    bounds: CANARY_BOUNDS,
    options: {
      zoomSnap: 0.25,
      zoomControl: false,
      attributionControl: false,
      dragging: false,
      scrollWheelZoom: false,
      doubleClickZoom: false,
      touchZoom: false,
      boxZoom: false,
      keyboard: false,
    },
  },
};

/**
 * One Leaflet map with an imperative GeoJSON layer on a canvas renderer: the layer is re-created on geometry
 * change and restyled on data/selection change.
 *
 * The map is created and destroyed inside a single effect, declared before the layer effects. React may
 * disconnect and reconnect effects without unmounting (Next keeps visited routes in <Activity>, StrictMode):
 * effects of one component re-run in declaration order, so the layers always attach to the fresh map. Never
 * keep the map in state or context (react-leaflet's MapContainer did, and crashed: Sentry VIVIENDAENCRISIS-WEB-1/2).
 */
function ZonesMap({
  variant,
  data,
  fills,
  selected,
  onSelect,
  tooltip,
  attribution,
}: ZonesMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const colorRef = useRef<(token: string) => string>(() => "#d9d4ca");
  const layerRef = useRef<L.GeoJSON | null>(null);
  // Latest callbacks without re-creating the layer.
  const cb = useRef({ onSelect, tooltip });
  useEffect(() => {
    cb.current = { onSelect, tooltip };
  });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const { bounds, options } = MAP_OPTIONS[variant];
    const map = L.map(el, {
      ...options,
      preferCanvas: true,
      dragging: options.dragging ?? !L.Browser.mobile,
    }).fitBounds(bounds, { animate: false });
    colorRef.current = tokenResolver(el);
    // Re-measures the map when its container is resized (responsive layout, no stale canvas).
    const ro = new ResizeObserver(() => map.invalidateSize({ animate: false }));
    ro.observe(el);
    mapRef.current = map;
    return () => {
      ro.disconnect();
      // Layer first: removing paths after the canvas renderer queues a redraw on a destroyed context.
      layerRef.current?.remove();
      mapRef.current = null;
      layerRef.current = null;
      map.remove();
    };
  }, [variant]);

  const style = useMemo(
    () =>
      (code: string): L.PathOptions => {
        const isSelected = code === selected;
        return {
          fillColor: colorRef.current(fills.get(code) ?? "--no-data"),
          fillOpacity: 1,
          color: colorRef.current("--color-black"),
          weight: isSelected ? 3 : 0.5,
          opacity: isSelected ? 1 : 0.7,
        };
      },
    [fills, selected],
  );
  const styleRef = useRef(style);
  // Declared before the layer effect so a freshly created layer already uses the latest style.
  useEffect(() => {
    styleRef.current = style;
  }, [style]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const layer = L.geoJSON<ZoneProps>(data, {
      style: (f) => styleRef.current(f?.properties.code ?? ""),
      onEachFeature: (f, l) => {
        const code = f.properties.code;
        l.bindTooltip(() => tooltipNode(cb.current.tooltip(code)), {
          sticky: true,
          className: styles.tooltip,
        });
        l.on({
          click: () => cb.current.onSelect(code),
          mouseover: (e) => (e.target as L.Path).setStyle({ weight: 2, opacity: 1 }),
          mouseout: (e) => (e.target as L.Path).setStyle(styleRef.current(code)),
        });
      },
    });
    layer.addTo(map);
    layerRef.current = layer;
    if (attribution) map.attributionControl.addAttribution(attribution);
    if (variant === "main") {
      const { bounds } = MAP_OPTIONS.main;
      const b = data.features.length ? layer.getBounds() : bounds;
      map.fitBounds(b.isValid() ? b : bounds, { padding: [8, 8], animate: false });
    }
    return () => {
      // The map effect's cleanup may already have removed the map (and this layer with it).
      if (mapRef.current !== map) return;
      if (attribution) map.attributionControl.removeAttribution(attribution);
      layer.remove();
      layerRef.current = null;
    };
  }, [data, attribution, variant]);

  useEffect(() => {
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!map || !layer) return;
    let selectedLayer: L.Path | null = null;
    layer.eachLayer((l) => {
      const path = l as L.Path & { feature?: { properties: { code: string } } };
      const code = path.feature?.properties.code ?? "";
      path.setStyle(style(code));
      if (code === selected) selectedLayer = path;
    });
    const sel = selectedLayer as (L.Path & { getBounds?: () => L.LatLngBounds }) | null;
    if (sel) {
      sel.bringToFront();
      const b = sel.getBounds?.();
      if (b?.isValid() && !map.getBounds().contains(b))
        map.fitBounds(b, { maxZoom: 9, padding: [24, 24] });
    }
  }, [style, selected, data]);

  return <div ref={containerRef} className={styles.map} />;
}

/**
 * Tile-less Leaflet choropleth (cream background, thin black borders) with a Canary Islands inset.
 * No third-party tiles: faster, no tracking, and the classes read better without a basemap.
 */
export default function ChoroplethMap(props: ChoroplethMapProps) {
  const { main, canary, insetLabel, attribution, ...rest } = props;
  const drilled = canary.features.length === 0;
  return (
    <div className={styles.frame}>
      <ZonesMap {...rest} variant="main" data={main} attribution={attribution} />
      {!drilled && (
        <div className={styles.inset} role="group" aria-label={insetLabel}>
          <ZonesMap {...rest} variant="inset" data={canary} />
        </div>
      )}
    </div>
  );
}
