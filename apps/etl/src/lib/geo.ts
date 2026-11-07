/**
 * Geometry helpers: ring cleaning, RFC 7946 winding and spherical area.
 */
import type { MultiPolygon, Polygon, Position } from "geojson";
import polygonClipping, { type Geom } from "polygon-clipping";

const R = 6378137; // WGS84 equatorial radius (m)
const rad = (d: number) => (d * Math.PI) / 180;

/** Signed spherical ring area in m² (positive = counter-clockwise), as in @turf/area. */
export function ringArea(ring: Position[]): number {
  let total = 0;
  const n = ring.length;
  if (n < 3) return 0;
  for (let i = 0; i < n - 1; i++) {
    const [x1, y1] = ring[i];
    const [x2, y2] = ring[i + 1];
    total += (rad(x2) - rad(x1)) * (2 + Math.sin(rad(y1)) + Math.sin(rad(y2)));
  }
  return (total * R * R) / 2;
}

/** Removes consecutive duplicate points and ensures the ring is closed. Returns null if degenerate. */
export function cleanRing(ring: Position[]): Position[] | null {
  const out: Position[] = [];
  for (const p of ring) {
    const q = [Math.round(p[0] * 1e6) / 1e6, Math.round(p[1] * 1e6) / 1e6];
    const last = out[out.length - 1];
    if (!last || last[0] !== q[0] || last[1] !== q[1]) out.push(q);
  }
  if (out.length && (out[0][0] !== out[out.length - 1][0] || out[0][1] !== out[out.length - 1][1]))
    out.push([...out[0]]);
  // A valid linear ring needs >= 4 positions (3 distinct + closing) and non-zero area.
  if (out.length < 4 || Math.abs(ringArea(out)) < 1e-6) return null;
  return out;
}

/** RFC 7946: exterior rings counter-clockwise, holes clockwise. */
function orient(ring: Position[], exterior: boolean): Position[] {
  const ccw = ringArea(ring) > 0;
  return ccw === exterior ? ring : [...ring].reverse();
}

function cleanPolygon(rings: Position[][]): Position[][] | null {
  const [outer, ...holes] = rings;
  const o = outer ? cleanRing(outer) : null;
  if (!o) return null;
  const hs = holes.map((h) => cleanRing(h)).filter((h): h is Position[] => h !== null);
  return [orient(o, true), ...hs.map((h) => orient(h, false))];
}

/** Cleans a (Multi)Polygon. Returns null when nothing valid remains. */
export function cleanGeometry(
  g: Polygon | MultiPolygon | null | undefined,
): Polygon | MultiPolygon | null {
  if (!g) return null;
  if (g.type === "Polygon") {
    const p = cleanPolygon(g.coordinates);
    return p ? { type: "Polygon", coordinates: p } : null;
  }
  if (g.type === "MultiPolygon") {
    const ps = g.coordinates.map(cleanPolygon).filter((p): p is Position[][] => p !== null);
    if (ps.length === 0) return null;
    if (ps.length === 1) return { type: "Polygon", coordinates: ps[0] };
    return { type: "MultiPolygon", coordinates: ps };
  }
  return null;
}

/**
 * Repairs self-crossing / self-touching rings (artifacts of TopoJSON simplification and
 * quantization) by computing the polygon union with itself (non-zero rule).
 */
export function repairGeometry(g: Polygon | MultiPolygon): Polygon | MultiPolygon | null {
  const input = (g.type === "Polygon" ? [g.coordinates] : g.coordinates) as Geom;
  const result = polygonClipping.union(input);
  return cleanGeometry({ type: "MultiPolygon", coordinates: result as Position[][][] });
}

/** Area in km² of a (Multi)Polygon (exterior minus holes). */
export function geometryAreaKm2(g: Polygon | MultiPolygon): number {
  const polys = g.type === "Polygon" ? [g.coordinates] : g.coordinates;
  let m2 = 0;
  for (const [outer, ...holes] of polys) {
    m2 += Math.abs(ringArea(outer));
    for (const h of holes) m2 -= Math.abs(ringArea(h));
  }
  return m2 / 1e6;
}
