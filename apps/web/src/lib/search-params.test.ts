import { describe, expect, it } from "vitest";
import {
  clampYear,
  loadEvolutionParams,
  loadRankingParams,
  pickZones,
  serializeEvolution,
} from "./search-params";

describe("search params", () => {
  it("reads repeated zones, drops invalid codes and falls back to the defaults", () => {
    const p = loadEvolutionParams({ zone: ["38038", "<script>", "CA13"], measure: "nope" });
    expect(p.zone).toEqual(["38038", "CA13"]);
    expect(p.measure).toBe("sale_eur_m2");
    expect(p.from).toBeNull();
  });

  it("de-duplicates and caps zones", () => {
    expect(pickZones(["ES", "CA13", "ES"], [])).toEqual(["ES", "CA13"]);
    expect(pickZones(["CA01", "CA02", "CA03", "CA04", "CA05", "CA06"], [], 5)).toHaveLength(5);
    expect(pickZones([], ["ES"])).toEqual(["ES"]);
  });

  it("clamps years to the published range", () => {
    expect(clampYear(1990, 2010, 2024, 2020)).toBe(2010);
    expect(clampYear(2030, 2010, 2024, 2020)).toBe(2024);
    expect(clampYear(null, 2010, 2024, 2020)).toBe(2020);
  });

  it("leaves params without a default empty when invalid", () => {
    const p = loadRankingParams({ level: "municipality", parent: "8", dir: "up" });
    expect(p).toMatchObject({ level: "municipality", parent: null, dir: null, sort: "value" });
  });

  it("writes repeated keys and omits defaults", () => {
    expect(
      serializeEvolution("/prices/evolution", { zone: ["ES", "CA13"], measure: "sale_eur_m2" }),
    ).toBe("/prices/evolution?zone=ES&zone=CA13");
  });
});
