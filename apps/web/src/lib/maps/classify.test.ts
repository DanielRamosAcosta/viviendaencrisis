import { describe, expect, it } from "vitest";
import { classIndex, quantileBreaks, scaleStep } from "./classify";

describe("quantileBreaks", () => {
  it("splits values into 5 quantile classes covering the full range", () => {
    const values = Array.from({ length: 100 }, (_, i) => i + 1);
    const ranges = quantileBreaks(values);
    expect(ranges).toHaveLength(5);
    expect(ranges[0].min).toBe(1);
    expect(ranges[4].max).toBe(100);
    for (let i = 1; i < ranges.length; i++) expect(ranges[i].min).toBe(ranges[i - 1].max);
  });

  it("puts roughly the same number of values in each class", () => {
    const values = Array.from({ length: 50 }, (_, i) => i * i); // skewed
    const ranges = quantileBreaks(values);
    const counts = ranges.map(() => 0);
    for (const v of values) counts[classIndex(v, ranges)]++;
    for (const c of counts) expect(c).toBeGreaterThanOrEqual(8);
  });

  it("ignores non-finite values and is order independent", () => {
    expect(quantileBreaks([5, NaN, 1, Infinity, 3])).toEqual(quantileBreaks([1, 3, 5]));
  });

  it("returns fewer classes when there are few distinct values", () => {
    expect(quantileBreaks([2, 2, 2])).toEqual([{ min: 2, max: 2 }]);
    const two = quantileBreaks([1, 1, 9, 9]);
    expect(two).toHaveLength(2);
    expect([classIndex(1, two), classIndex(9, two)]).toEqual([0, 1]);
    expect(quantileBreaks([1, 5, 9])).toHaveLength(3);
    expect(quantileBreaks([])).toEqual([]);
  });
});

describe("classIndex", () => {
  const ranges = [
    { min: 0, max: 10 },
    { min: 10, max: 20 },
    { min: 20, max: 30 },
  ];
  it("finds the class by upper bound and clamps out-of-range values", () => {
    expect(classIndex(0, ranges)).toBe(0);
    expect(classIndex(10, ranges)).toBe(0);
    expect(classIndex(10.5, ranges)).toBe(1);
    expect(classIndex(99, ranges)).toBe(2);
    expect(classIndex(-5, ranges)).toBe(0);
  });
  it("returns -1 for missing data", () => {
    expect(classIndex(null, ranges)).toBe(-1);
    expect(classIndex(undefined, ranges)).toBe(-1);
    expect(classIndex(NaN, ranges)).toBe(-1);
    expect(classIndex(5, [])).toBe(-1);
  });
});

describe("scaleStep", () => {
  it("spreads fewer classes across cream → red", () => {
    expect([0, 1, 2, 3, 4].map((i) => scaleStep(i, 5))).toEqual([0, 1, 2, 3, 4]);
    expect([0, 1].map((i) => scaleStep(i, 2))).toEqual([0, 4]);
    expect(scaleStep(0, 1)).toBe(4);
    expect(scaleStep(-1, 5)).toBe(-1);
  });
});
