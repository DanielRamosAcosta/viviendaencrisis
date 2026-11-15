import { describe, expect, it } from "vitest";
import {
  filterByProvince,
  geoUrl,
  isCanary,
  joinSnapshot,
  provinceOf,
  splitCanary,
  topoToFeatures,
  type Topology,
} from "./geometry";

// Two unit squares sharing an arc, quantized-free (arcs in absolute coordinates).
const topology = {
  type: "Topology",
  arcs: [
    [
      [0, 0],
      [0, 1],
    ],
    [
      [0, 1],
      [1, 1],
      [1, 0],
      [0, 0],
    ],
    [
      [0, 0],
      [-1, 0],
      [-1, 1],
      [0, 1],
    ],
  ],
  objects: {
    municipalities: {
      type: "GeometryCollection",
      geometries: [
        { type: "Polygon", arcs: [[0, 1]], properties: { code: "28079", name: "Madrid" } },
        {
          type: "Polygon",
          arcs: [[2, -1]],
          properties: { code: "35016", name: "Las Palmas de Gran Canaria" },
        },
        { type: "Polygon", arcs: [], properties: { code: "08019", name: "Sin geometría" } },
      ],
    },
  },
} as unknown as Topology;

describe("topoToFeatures", () => {
  it("converts a TopoJSON object into GeoJSON features with {code, name}", () => {
    const fc = topoToFeatures(topology, "municipalities");
    expect(fc.type).toBe("FeatureCollection");
    expect(fc.features.map((f) => f.properties)).toEqual([
      { code: "28079", name: "Madrid" },
      { code: "35016", name: "Las Palmas de Gran Canaria" },
      { code: "08019", name: "Sin geometría" },
    ]);
    expect(fc.features[0].geometry.type).toBe("Polygon");
  });

  it("falls back to the first object when the name differs (legacy ETL names)", () => {
    expect(topoToFeatures(topology, "municipios").features).toHaveLength(3);
  });
});

describe("codes", () => {
  it("derives provinces and detects the Canary Islands", () => {
    expect(provinceOf("28079")).toBe("28");
    expect(provinceOf("28")).toBe("28");
    expect(provinceOf("CA13")).toBeNull();
    expect(isCanary("CA05")).toBe(true);
    expect(isCanary("38038")).toBe(true);
    expect(isCanary("35")).toBe(true);
    expect(isCanary("28079")).toBe(false);
  });

  it("builds static geometry URLs, detailed per province on drill-down", () => {
    expect(geoUrl("region")).toBe("/geo/regions.topojson");
    expect(geoUrl("municipality")).toBe("/geo/municipalities.topojson");
    expect(geoUrl("municipality", "28")).toBe("/geo/municipalities/28.topojson");
  });
});

describe("feature helpers", () => {
  const fc = topoToFeatures(topology, "municipalities");

  it("splits the Canary Islands into the inset", () => {
    const { main, canary } = splitCanary(fc);
    expect(main.features.map((f) => f.properties.code)).toEqual(["28079", "08019"]);
    expect(canary.features.map((f) => f.properties.code)).toEqual(["35016"]);
  });

  it("filters municipalities by province", () => {
    expect(filterByProvince(fc, "28").features.map((f) => f.properties.code)).toEqual(["28079"]);
  });

  it("joins snapshot values by code, keeping zones without data", () => {
    const rows = joinSnapshot(fc, [
      { geoCode: "28079", name: "Madrid", value: 4100, year: 2025, period: 2, yoyPct: 8.2 },
      { geoCode: "99999", name: "Unmatched", value: 1, year: 2025, period: 2, yoyPct: null },
    ]);
    expect(rows).toEqual([
      { code: "28079", name: "Madrid", value: 4100, yoyPct: 8.2 },
      { code: "35016", name: "Las Palmas de Gran Canaria", value: null, yoyPct: null },
      { code: "08019", name: "Sin geometría", value: null, yoyPct: null },
    ]);
  });
});
