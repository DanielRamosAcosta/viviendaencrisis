import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ApiError, GeoZone } from "@viviendaencrisis/shared";
import { setupTestApp } from "../helpers";
import { seed } from "../fixtures/data";

let ctx: Awaited<ReturnType<typeof setupTestApp>>;
beforeAll(async () => {
  ctx = await setupTestApp();
  await seed(ctx.db);
});
afterAll(() => ctx.teardown());

const get = (url: string) => ctx.app.request(url);
const zones = async (url: string) => {
  const res = await get(url);
  expect(res.status).toBe(200);
  const body = await res.json();
  return GeoZone.array().parse(body);
};

describe("GET /api/geo", () => {
  it("lists the zones of a level without geometry", async () => {
    const res = await get("/api/geo?level=region");
    const body = await res.json();
    expect(body.map((z: { code: string }) => z.code)).toEqual(["CA09", "CA13"]);
    expect(body[0]).not.toHaveProperty("geometry");
    expect(body[0]).not.toHaveProperty("_id");
    expect(res.headers.get("cache-control")).toBe("public, max-age=3600, s-maxage=86400");
  });

  it("filters by parent", async () => {
    expect((await zones("/api/geo?parent=CA13")).map((z) => z.code)).toEqual(["28"]);
  });

  it("searches names ignoring case and accents, biggest first", async () => {
    expect((await zones("/api/geo?q=avila")).map((z) => z.name)).toEqual(["Ávila"]);
    expect((await zones("/api/geo?q=MADRID&level=municipality")).map((z) => z.code)).toEqual([
      "28079",
      "45087",
    ]);
  });

  it("treats regex characters in the search as plain text", async () => {
    expect(await zones("/api/geo?q=.*")).toEqual([]);
  });

  it("rejects an unknown level with the error envelope", async () => {
    const res = await get("/api/geo?level=planet");
    expect(res.status).toBe(400);
    expect(ApiError.parse(await res.json()).error.code).toBe("validation_error");
    expect(res.headers.get("cache-control")).toBeNull();
  });
});

describe("GET /api/geo/locate", () => {
  it("finds the municipality containing a point", async () => {
    const res = await get("/api/geo/locate?lat=40.4168&lng=-3.7038");
    expect(res.status).toBe(200);
    expect(GeoZone.parse(await res.json())).toMatchObject({
      code: "28079",
      name: "Madrid",
      parentCode: "28",
    });
  });

  it("honours the requested level", async () => {
    const res = await get("/api/geo/locate?lat=40.4168&lng=-3.7038&level=region");
    expect((await res.json()).code).toBe("CA13");
  });

  it("answers 404 for a point outside every zone", async () => {
    const res = await get("/api/geo/locate?lat=10&lng=10");
    expect(res.status).toBe(404);
    expect(ApiError.parse(await res.json()).error.code).toBe("not_found");
  });

  it("validates coordinates", async () => {
    expect((await get("/api/geo/locate?lat=100&lng=0")).status).toBe(400);
  });
});

describe("GET /api/geo/:code", () => {
  it("returns one zone", async () => {
    const res = await get("/api/geo/CA13");
    expect(res.status).toBe(200);
    expect(GeoZone.parse(await res.json())).toEqual({
      code: "CA13",
      level: "region",
      name: "Comunidad de Madrid",
      parentCode: "ES",
      properties: { population: 7_000_000, areaKm2: 8028 },
    });
  });

  it("answers 404 for an unknown code and 400 for a malformed one", async () => {
    expect((await get("/api/geo/99")).status).toBe(404);
    expect((await get("/api/geo/madrid")).status).toBe(400);
  });
});
