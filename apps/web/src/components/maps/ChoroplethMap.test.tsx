import { Activity } from "react";
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import type { ZoneCollection } from "@/lib/maps/geometry";
import ChoroplethMap from "./ChoroplethMap";

// Leaflet captures requestAnimationFrame on import: no frames means no canvas painting, which these tests
// do not assert (jsdom's fake canvas would otherwise throw from late redraw callbacks).
vi.hoisted(() => {
  window.requestAnimationFrame = () => 0;
  window.cancelAnimationFrame = () => undefined;
});

// jsdom has no canvas nor ResizeObserver: no-op doubles are enough for Leaflet's canvas renderer.
beforeAll(() => {
  const ctx = new Proxy({}, { get: () => () => undefined });
  HTMLCanvasElement.prototype.getContext = (() =>
    ctx) as unknown as HTMLCanvasElement["getContext"];
  const noop = () => undefined;
  globalThis.ResizeObserver = class {
    observe = noop;
    unobserve = noop;
    disconnect = noop;
  };
});
afterEach(cleanup);

const square = (code: string, lng: number, lat: number): ZoneCollection["features"][number] => ({
  type: "Feature",
  properties: { code, name: code },
  geometry: {
    type: "Polygon",
    coordinates: [
      [
        [lng, lat],
        [lng + 1, lat],
        [lng + 1, lat + 1],
        [lng, lat + 1],
        [lng, lat],
      ],
    ],
  },
});
const main = { type: "FeatureCollection", features: [square("28", -4, 40)] } as ZoneCollection;
const canary = {
  type: "FeatureCollection",
  features: [square("35", -16, 28)],
} as ZoneCollection;

function ActivityMap({ mode }: { mode: "visible" | "hidden" }) {
  return (
    <Activity mode={mode}>
      <ChoroplethMap
        main={main}
        canary={canary}
        fills={new globalThis.Map([["28", "--scale-3"]])}
        selected={null}
        onSelect={vi.fn()}
        tooltip={(code) => ({ name: code, value: "1" })}
        insetLabel="Canarias"
        attribution="INE"
      />
    </Activity>
  );
}

const livePanes = (root: HTMLElement) => root.querySelectorAll(".leaflet-overlay-pane canvas");

describe("ChoroplethMap", () => {
  it("draws the zones on the main map and the Canary inset", () => {
    const { container } = render(<ActivityMap mode="visible" />);
    expect(livePanes(container)).toHaveLength(2);
  });

  // Regression (Sentry VIVIENDAENCRISIS-WEB-1/2): Next keeps visited routes in <Activity>; going back
  // disconnects and reconnects every effect without unmounting. The map must survive that.
  it("survives effects being disconnected and reconnected (Activity hidden → visible)", () => {
    const errors: unknown[] = [];
    const onError = (e: ErrorEvent) => errors.push(e.error);
    window.addEventListener("error", onError);
    const { container, rerender } = render(<ActivityMap mode="visible" />);
    act(() => rerender(<ActivityMap mode="hidden" />));
    act(() => rerender(<ActivityMap mode="visible" />));
    act(() => rerender(<ActivityMap mode="hidden" />));
    act(() => rerender(<ActivityMap mode="visible" />));
    window.removeEventListener("error", onError);

    expect(errors).toEqual([]);
    expect(livePanes(container)).toHaveLength(2);
    expect(container.querySelectorAll(".leaflet-container")).toHaveLength(2);
  });
});
