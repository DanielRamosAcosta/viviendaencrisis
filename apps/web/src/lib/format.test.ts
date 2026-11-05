import { describe, expect, it } from "vitest";
import { formatNumber, formatPct } from "./format";

describe("format", () => {
  it("formats numbers in es-ES", () => {
    expect(formatNumber(1234567)).toBe("1.234.567");
    expect(formatNumber(null)).toBe("—");
  });
  it("formats percentages with sign", () => {
    expect(formatPct(3.21)).toBe("+3,2 %");
  });
});
