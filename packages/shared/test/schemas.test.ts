import { describe, expect, it } from "vitest";
import { GeoCode, SeriesQuery, periodLabel, AdminUpdateUserInput } from "../src";

describe("shared contracts", () => {
  it("accepts valid territorial codes", () => {
    for (const c of ["ES", "CA13", "28", "28079"]) expect(GeoCode.safeParse(c).success).toBe(true);
    for (const c of ["E", "CA1", "2807", "abc"]) expect(GeoCode.safeParse(c).success).toBe(false);
  });
  it("parses comma separated geo codes", () => {
    const q = SeriesQuery.parse({ geo: "CA13,CA09", indicator: "sale" });
    expect(q.geo).toEqual(["CA13", "CA09"]);
  });
  it("labels periods", () => {
    expect(periodLabel(2024, 3)).toBe("2024-Q3");
    expect(periodLabel(2024, 0)).toBe("2024");
  });
  it("rejects empty admin updates", () => {
    expect(AdminUpdateUserInput.safeParse({}).success).toBe(false);
    expect(AdminUpdateUserInput.safeParse({ role: "admin" }).success).toBe(true);
  });
});
