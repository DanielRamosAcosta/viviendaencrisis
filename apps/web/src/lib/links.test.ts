import { describe, expect, it } from "vitest";
import { compareHref, downloadHref, evolutionHref, mapHref } from "./links";

describe("cross-links", () => {
  it("evolution carries the zones and a supported measure", () => {
    expect(evolutionHref(["38038"], "rent_eur_month")).toBe(
      "/prices/evolution?zone=38038&measure=rent_eur_month",
    );
    expect(evolutionHref(["08"], "tension")).toBe("/prices/evolution?zone=08");
  });

  it("compare adds Spain to a single zone and maps €/month to €/m²", () => {
    expect(compareHref(["38038"], "rent_eur_month")).toBe(
      "/prices/compare?zone=38038&zone=ES&measure=rent_eur_m2",
    );
    expect(compareHref(["CA13", "CA09"])).toBe("/prices/compare?zone=CA13&zone=CA09");
  });

  it("map opens the level of the zone", () => {
    expect(mapHref("38038", "rent_eur_m2")).toBe(
      "/prices/map?metric=rent_eur_m2&level=municipality&parent=38&zone=38038",
    );
    expect(mapHref("CA05")).toBe("/prices/map?level=region&zone=CA05");
    expect(mapHref("ES")).toBe("/prices/map");
  });

  it("download preselects indicator, level and zones", () => {
    expect(downloadHref(["38038"], "rent", "eur_month")).toBe(
      "/data/download?indicator=rent&unit=eur_month&level=municipality&zone=38038",
    );
  });
});
