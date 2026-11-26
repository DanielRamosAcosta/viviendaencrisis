/**
 * Tiny tileable textures for the site-wide "worn print" feel (generated once, committed to public/textures):
 *  - press.png: a sparse halftone dot screen with ink specks and worn patches, as an overlay (multiply).
 *  - rough.png: an alpha mask, opaque with small ink dropouts, for rough edges on display type and wedges.
 * Both tile seamlessly (noise is wrapped on the tile size).
 *
 * Usage: pnpm --filter @viviendaencrisis/web exec tsx scripts/images/textures.mts
 */
import { mkdir } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const outDir = path.resolve(import.meta.dirname, "../../public/textures");
await mkdir(outDir, { recursive: true });

const hash = (x: number, y: number, seed: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453;
  return s - Math.floor(s);
};
/** Value noise wrapped on a period of `p` lattice cells, so the tile repeats seamlessly. */
function tiledNoise(x: number, y: number, p: number, seed: number) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const fx = x - xi;
  const fy = y - yi;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const h = (i: number, j: number) => hash(((i % p) + p) % p, ((j % p) + p) % p, seed);
  const a = h(xi, yi);
  const b = h(xi + 1, yi);
  const c = h(xi, yi + 1);
  const d = h(xi + 1, yi + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

async function write(name: string, size: number, pixel: (x: number, y: number) => number[]) {
  const buf = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) buf.set(pixel(x, y), (y * size + x) * 4);
  const file = path.join(outDir, name);
  const info = await sharp(buf, { raw: { width: size, height: size, channels: 4 } })
    .png({ compressionLevel: 9, palette: true, colors: 16 })
    .toFile(file);
  console.log(`${path.relative(process.cwd(), file)} ${size}x${size} ${info.size} B`);
}

// Overlay: dark ink at varying alpha. A 6 px dot screen faded in and out by noise, plus specks.
const PRESS = 192;
await write("press.png", PRESS, (x, y) => {
  const cell = 6;
  const cx = (x % cell) - cell / 2 + 0.5;
  const cy = (y % cell) - cell / 2 + 0.5;
  const field = tiledNoise((x / PRESS) * 6, (y / PRESS) * 6, 6, 1);
  const radius = 1.4 * Math.max(0, field - 0.35) * 2;
  const dot = Math.hypot(cx, cy) < radius ? 0.55 : 0;
  const speck = hash(x, y, 2) < 0.012 ? 0.8 : 0;
  const worn = tiledNoise((x / PRESS) * 12, (y / PRESS) * 12, 12, 3) > 0.8 ? 0.06 : 0;
  const alpha = Math.max(dot, speck, worn);
  return [26, 22, 18, Math.round(alpha * 255)];
});

// Mask: white = keep ink. Mostly opaque, with small, clustered dropouts like a worn letterpress.
const ROUGH = 160;
await write("rough.png", ROUGH, (x, y) => {
  const n =
    tiledNoise((x / ROUGH) * 20, (y / ROUGH) * 20, 20, 4) * 0.7 +
    tiledNoise((x / ROUGH) * 50, (y / ROUGH) * 50, 50, 5) * 0.3;
  const hole = n < 0.2 || hash(x, y, 6) < 0.02;
  return [255, 255, 255, hole ? 0 : 255];
});
