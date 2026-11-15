"use client";

// Client-only (next/dynamic ssr:false): small static locator, the municipality in red within its province.
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect, useRef } from "react";
import { loadFeatures } from "@/lib/maps/data";
import { provinceOf, type ZoneProps } from "@/lib/maps/geometry";
import styles from "./ChoroplethMap.module.css";

interface LocatorMapProps {
  code: string;
  label: string;
}

export default function LocatorMap({ code, label }: LocatorMapProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    const province = provinceOf(code);
    if (!el || !province) return;
    const css = getComputedStyle(document.documentElement);
    const color = (n: string, f: string) => css.getPropertyValue(n).trim() || f;
    const map = L.map(el, {
      preferCanvas: true,
      zoomSnap: 0.1,
      zoomControl: false,
      attributionControl: false,
      dragging: false,
      scrollWheelZoom: false,
      doubleClickZoom: false,
      touchZoom: false,
      boxZoom: false,
      keyboard: false,
    }).fitBounds([
      [35.1, -9.6],
      [43.9, 4.6],
    ]);
    let alive = true;
    loadFeatures("municipality", province)
      .then((fc) => {
        if (!alive) return;
        const layer = L.geoJSON<ZoneProps>(fc, {
          style: (f) => {
            const me = f?.properties.code === code;
            return {
              fillColor: me ? color("--color-red", "#cc0000") : color("--scale-0", "#f5e6c8"),
              fillOpacity: 1,
              color: color("--color-black", "#1a1a1a"),
              weight: me ? 1.5 : 0.4,
            };
          },
        }).addTo(map);
        const b = layer.getBounds();
        if (b.isValid()) map.fitBounds(b, { padding: [6, 6], animate: false });
      })
      .catch(() => undefined);
    return () => {
      alive = false;
      map.remove();
    };
  }, [code]);

  return <div ref={ref} className={styles.map} role="img" aria-label={label} />;
}
