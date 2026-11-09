import { describe, expect, it } from "vitest";
import { DEFAULT_NEXT, loginHref, safeNextPath } from "./next-path";

describe("safeNextPath", () => {
  it.each(["/account", "/admin/users?page=2", "/prices/map#x"])("keeps internal path %s", (p) => {
    expect(safeNextPath(p)).toBe(p);
  });

  it.each([
    undefined,
    "",
    "https://evil.example",
    "//evil.example",
    "/\\evil.example",
    "javascript:alert(1)",
    "/login?next=/admin",
    "/ok\n",
    ["/account"],
  ])("rejects %s", (p) => {
    expect(safeNextPath(p)).toBe(DEFAULT_NEXT);
  });

  it("builds an encoded login href", () => {
    expect(loginHref("/admin/users?page=2")).toBe("/login?next=%2Fadmin%2Fusers%3Fpage%3D2");
  });
});
