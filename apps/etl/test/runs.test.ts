import { describe, expect, it } from "vitest";
import { buildLoadRun, ETL_RUNS_COLLECTION, LAST_LOAD_ID } from "../src/lib/runs.js";

describe("load run metadata", () => {
  it("builds a single last-load document with the timestamp and counts", () => {
    const at = new Date("2026-12-05T18:00:00Z");
    expect(buildLoadRun({ geodata: 8200, priceSeries: 450000 }, at)).toEqual({
      _id: LAST_LOAD_ID,
      loadedAt: at,
      geodata: 8200,
      priceSeries: 450000,
    });
    expect(ETL_RUNS_COLLECTION).toBe("etl_runs");
  });
});
