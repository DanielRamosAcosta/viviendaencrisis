import { describe, expect, it } from "vitest";
import { formatAxisTick, formatSignedPct, formatUnitValue } from "./format";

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
