import { describe, expect, it } from "vitest";
import { buildHref, parseEnum, parseYear, parseZones } from "./params";
import { formatAxisTick, formatSignedPct, formatUnitValue } from "./format";

describe("parseZones", () => {
  it("accepts repeated and comma-separated codes, validated and de-duplicated", () => {
    expect(parseZones(["ES", "CA13,28", "CA13"], [])).toEqual(["ES", "CA13", "28"]);
  });
  it("drops invalid codes and caps the selection", () => {
    expect(parseZones("XX,1,ES,CA01,CA02,CA03,CA04,CA05", [], 5)).toEqual([
      "ES",
      "CA01",
      "CA02",
      "CA03",
      "CA04",
    ]);
  });
  it("falls back when nothing valid is given", () => {
    expect(parseZones(undefined, ["ES"])).toEqual(["ES"]);
    expect(parseZones("<script>", ["ES"])).toEqual(["ES"]);
  });
});

describe("parseEnum / parseYear", () => {
  it("only accepts allowed values", () => {
    expect(parseEnum("rent", ["sale", "rent"] as const, "sale")).toBe("rent");
    expect(parseEnum("x", ["sale", "rent"] as const, "sale")).toBe("sale");
  });
  it("clamps years into range", () => {
    expect(parseYear("1990", 2010, 2024, 2020)).toBe(2010);
    expect(parseYear("2030", 2010, 2024, 2020)).toBe(2024);
    expect(parseYear("abc", 2010, 2024, 2020)).toBe(2020);
  });
});

describe("buildHref", () => {
  it("repeats array keys and drops empty values", () => {
    expect(buildHref("/p", { zone: ["ES", "CA13"], from: 2015, to: undefined, q: "" })).toBe(
      "/p?zone=ES&zone=CA13&from=2015",
    );
  });
});

describe("chart formatting (es-ES)", () => {
  it("uses decimals suited to the unit", () => {
    expect(formatUnitValue(2345.6, "eur_m2")).toBe("2.346");
    expect(formatUnitValue(12.345, "eur_m2")).toBe("12,35");
    expect(formatUnitValue(1050, "eur_month")).toBe("1.050");
    expect(formatUnitValue(104.26, "index")).toBe("104,3");
    expect(formatUnitValue(null, "pct")).toBe("—");
  });
  it("formats signed percentages with a true minus sign", () => {
    expect(formatSignedPct(3.21)).toBe("+3,2 %");
    expect(formatSignedPct(-1)).toBe("−1,0 %");
  });
  it("compacts large axis ticks", () => {
    expect(formatAxisTick(35400)).toMatch(/^35,4\smil$/);
    expect(formatAxisTick(2500)).toBe("2.500");
  });
});
