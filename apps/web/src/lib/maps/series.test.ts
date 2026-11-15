import { describe, expect, it } from "vitest";
import { latestWithYoy } from "./series";

const p = (year: number, period: number, value: number) => ({
  year,
  period,
  value,
  label: `${year}-Q${period}`,
});

describe("latestWithYoy", () => {
  it("returns the latest point and the change vs the same quarter a year earlier", () => {
    const r = latestWithYoy([p(2024, 1, 100), p(2024, 2, 110), p(2025, 1, 105), p(2025, 2, 121)]);
    expect(r?.last).toEqual(p(2025, 2, 121));
    expect(r?.yoyPct).toBeCloseTo(10);
  });

  it("has null YoY when the previous-year point is missing", () => {
    expect(latestWithYoy([p(2025, 1, 1), p(2025, 2, 2)])?.yoyPct).toBeNull();
  });

  it("returns null for an empty series", () => {
    expect(latestWithYoy([])).toBeNull();
  });
});
