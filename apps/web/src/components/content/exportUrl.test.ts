import { describe, expect, it } from "vitest";
import { buildExportUrl, MAX_ZONES } from "./exportUrl";

describe("buildExportUrl", () => {
  it("builds the CSV export URL with indicator, unit and zones", () => {
    const url = new URL(
      buildExportUrl("https://api.example.com/", {
        indicator: "rent:eur_month",
        geo: ["CA13", "28079"],
      }),
    );
    expect(url.pathname).toBe("/api/prices/export.csv");
    expect(url.searchParams.get("geo")).toBe("CA13,28079");
    expect(url.searchParams.get("indicator")).toBe("rent");
    expect(url.searchParams.get("unit")).toBe("eur_month");
    expect(url.searchParams.has("from")).toBe(false);
  });

  it("adds the optional year range and caps the number of zones", () => {
    const geo = Array.from({ length: 12 }, (_, i) => `CA${String(i + 1).padStart(2, "0")}`);
    const url = new URL(
      buildExportUrl("http://localhost:8080", {
        indicator: "sale:eur_m2",
        geo,
        from: 2015,
        to: 2024,
      }),
    );
    expect(url.searchParams.get("geo")?.split(",")).toHaveLength(MAX_ZONES);
    expect(url.searchParams.get("from")).toBe("2015");
    expect(url.searchParams.get("to")).toBe("2024");
  });
});
