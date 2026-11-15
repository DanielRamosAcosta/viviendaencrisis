"use client";

// Client-only (imported via next/dynamic with ssr:false): Leaflet touches `window` on import.
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect, useMemo, useRef } from "react";
import { MapContainer, useMap } from "react-leaflet";
import type { ZoneCollection, ZoneProps } from "@/lib/maps/geometry";
import styles from "./ChoroplethMap.module.css";

/** Tooltip lines for one zone, already translated and formatted by the parent. */
export interface ZoneTooltip {
  name: string;
  value: string;
  yoy?: string;
}

export interface ChoroplethMapProps {
  main: ZoneCollection;
  /** Canary Islands features, drawn in an inset (empty when drilled into a province). */
  canary: ZoneCollection;
  /** Colour step 0-4 per code (-1 or absent: no data). */
  steps: ReadonlyMap<string, number>;
  selected: string | null;
  onSelect: (code: string) => void;
  tooltip: (code: string) => ZoneTooltip;
  insetLabel: string;
  attribution: string;
}

const SPAIN_BOUNDS = L.latLngBounds([35.1, -9.6], [43.9, 4.6]);
const CANARY_BOUNDS = L.latLngBounds([27.6, -18.2], [29.45, -13.4]);

/** Reads choropleth tokens from globals.css so the canvas uses the same palette as the legend. */
function readPalette() {
  const css = getComputedStyle(document.documentElement);
  const v = (name: string, fallback: string) => css.getPropertyValue(name).trim() || fallback;
  return {
    scale: [
      v("--scale-0", "#f5e6c8"),
      v("--scale-1", "#ecc3a0"),
      v("--scale-2", "#e09a78"),
      v("--scale-3", "#d66a50"),
      v("--scale-4", "#cc0000"),
    ],
    noData: v("--no-data", "#d9d4ca"),
    stroke: v("--color-black", "#1a1a1a"),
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
  return root;
}

interface LayerProps extends Omit<
  ChoroplethMapProps,
  "main" | "canary" | "insetLabel" | "attribution"
> {
  data: ZoneCollection;
  bounds: L.LatLngBounds;
  fit: boolean;
  attribution?: string;
}

/** Imperative GeoJSON layer on a canvas renderer: re-created on geometry change, restyled on data/selection change. */
function ZonesLayer({
  data,
  steps,
  selected,
  onSelect,
  tooltip,
  bounds,
  fit,
  attribution,
}: LayerProps) {
  const map = useMap();
  const layerRef = useRef<L.GeoJSON | null>(null);
  const palette = useMemo(() => readPalette(), []);
  // Latest callbacks without re-creating the layer.
  const cb = useRef({ onSelect, tooltip });
  useEffect(() => {
    cb.current = { onSelect, tooltip };
  });

  const style = useMemo(
    () =>
      (code: string): L.PathOptions => {
        const step = steps.get(code) ?? -1;
        const isSelected = code === selected;
        return {
          fillColor: step < 0 ? palette.noData : palette.scale[step],
          fillOpacity: 1,
          color: palette.stroke,
          weight: isSelected ? 3 : 0.5,
          opacity: isSelected ? 1 : 0.7,
        };
      },
    [steps, selected, palette],
  );
  const styleRef = useRef(style);
  // Declared before the layer effect so a freshly created layer already uses the latest style.
  useEffect(() => {
    styleRef.current = style;
  }, [style]);

  useEffect(() => {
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
    if (fit) {
      const b = data.features.length ? layer.getBounds() : bounds;
      map.fitBounds(b.isValid() ? b : bounds, { padding: [8, 8], animate: false });
    }
    return () => {
      if (attribution) map.attributionControl.removeAttribution(attribution);
      layer.remove();
      layerRef.current = null;
    };
  }, [data, map, bounds, fit, attribution]);

  useEffect(() => {
    const layer = layerRef.current;
    if (!layer) return;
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
  }, [style, selected, map]);

  return null;
}

/** Re-measures the map when its container is resized (responsive layout, no stale tiles/canvas). */
function AutoResize() {
  const map = useMap();
  useEffect(() => {
    const ro = new ResizeObserver(() => map.invalidateSize({ animate: false }));
    ro.observe(map.getContainer());
    return () => ro.disconnect();
  }, [map]);
  return null;
}

/**
 * Tile-less Leaflet choropleth (cream background, thin black borders) with a Canary Islands inset.
 * No third-party tiles: faster, no tracking, and the classes read better without a basemap.
 */
export default function ChoroplethMap(props: ChoroplethMapProps) {
  const { main, canary, insetLabel, attribution, ...rest } = props;
  const drilled = canary.features.length === 0;
  const mobile = L.Browser.mobile;
  return (
    <div className={styles.frame}>
      <MapContainer
        className={styles.map}
        bounds={SPAIN_BOUNDS}
        zoomSnap={0.25}
        minZoom={4}
        maxZoom={12}
        preferCanvas
        scrollWheelZoom={false}
        dragging={!mobile}
        attributionControl
      >
        <AutoResize />
        <ZonesLayer {...rest} data={main} bounds={SPAIN_BOUNDS} fit attribution={attribution} />
      </MapContainer>
      {!drilled && (
        <div className={styles.inset} role="group" aria-label={insetLabel}>
          <MapContainer
            className={styles.map}
            bounds={CANARY_BOUNDS}
            zoomSnap={0.25}
            preferCanvas
            zoomControl={false}
            attributionControl={false}
            dragging={false}
            scrollWheelZoom={false}
            doubleClickZoom={false}
            touchZoom={false}
            boxZoom={false}
            keyboard={false}
          >
            <AutoResize />
            <ZonesLayer {...rest} data={canary} bounds={CANARY_BOUNDS} fit={false} />
          </MapContainer>
        </div>
      )}
    </div>
  );
}
