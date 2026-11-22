import { describe, expect, it } from "vitest";
import type { TensionItem } from "@viviendaencrisis/shared";
import type { ZoneCollection } from "./geometry";
import { countByStatus, joinTension, sortTension, statusOf, TENSION_FILL } from "./tension";

const square = { type: "Polygon" as const, coordinates: [] };
const fc: ZoneCollection = {
  type: "FeatureCollection",
  features: ["28079", "28065", "28006", "28001"].map((code) => ({
    type: "Feature",
    geometry: square,
    properties: { code, name: `Zone ${code}` },
  })),
};

const item = (
  geoCode: string,
  status: TensionItem["status"],
  excessPp: number | null,
): TensionItem => ({
  geoCode,
  name: geoCode,
  rentGrowthPct: null,
  cpiGrowthPct: null,
  excessPp,
  priceCriterion: null,
  rentEffortPct: null,
  effortCriterion: null,
  status,
});

describe("tension layer", () => {
  const rows = joinTension(fc, [
    item("28079", "price", 9.5),
    item("28065", "none", -1),
    item("28006", "price", 14.2),
  ]);

  it("joins every geometry, missing items count as no data", () => {
    expect(rows.map(statusOf)).toEqual(["price", "none", "price", "no_data"]);
    expect(rows[3].name).toBe("Zone 28001");
  });

  it("counts zones per status", () => {
    expect(countByStatus(rows)).toEqual({ both: 0, price: 2, effort: 0, none: 1, no_data: 1 });
  });

  it("sorts by severity, then by excess over CPI", () => {
    expect(sortTension(rows).map((r) => r.code)).toEqual(["28006", "28079", "28065", "28001"]);
  });

  it("maps every status to a distinct fill token", () => {
    expect(new Set(Object.values(TENSION_FILL)).size).toBe(5);
  });
});
