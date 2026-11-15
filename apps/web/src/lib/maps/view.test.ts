import { describe, expect, it } from "vitest";
import { metricById } from "./indicators";
import { drillTargetFor, resolveLevel, viewQuery } from "./view";

describe("map view helpers", () => {
  const sale = metricById("sale_eur_m2");
  const hpi = metricById("hpi_index");

  it("resolves the displayed level", () => {
    expect(resolveLevel("28", sale, "region")).toBe("municipality");
    expect(resolveLevel(null, sale, "province")).toBe("province");
    expect(resolveLevel(null, hpi, "province")).toBe("region");
  });

  it("finds the province to drill into", () => {
    expect(drillTargetFor(null, "province", "28")).toBe("28");
    expect(drillTargetFor(null, "municipality", "28079")).toBe("28");
    expect(drillTargetFor(null, "region", "CA13")).toBeNull();
    expect(drillTargetFor("28", "municipality", "28079")).toBeNull();
    expect(drillTargetFor(null, "province", null)).toBeNull();
  });

  it("serialises the view into the URL", () => {
    expect(viewQuery({ metric: "sale_eur_m2", level: "province", parent: null, zone: null })).toBe(
      "?metric=sale_eur_m2&level=province",
    );
    expect(
      viewQuery({ metric: "rent_eur_m2", level: "municipality", parent: "28", zone: "28079" }),
    ).toBe("?metric=rent_eur_m2&level=municipality&parent=28&zone=28079");
  });
});
