/**
 * Photomontage fragments: cut a photographic fragment out of its flat white background and print it
 * as a two-ink risograph-like duotone (red silhouette plate + black shadow plate, both halftoned,
 * the red plate off register, ink dropping out on worn patches) on a TRANSPARENT sheet, so the
 * fragment can be repeated and layered over the site's flat colour blocks.
 *
 * The background is found by flood-filling near-white pixels from the borders, so white areas inside
 * the subject (placards, envelopes) are kept. Runs once at curation time; only the output is committed.
 *
 * With --ink, a single-ink (black only) version for laying over the red blocks, where a red plate would vanish.
 *
 * Usage: tsx scripts/images/cutout.mts <input> <output-name> [width=320] [--ink]
 */
import { mkdir } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const RED = [204, 0, 0] as const;
const BLACK = [26, 26, 26] as const;

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smoothstep = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const hash = (x: number, y: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
function valueNoise(x: number, y: number) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const fx = x - xi;
  const fy = y - yi;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi);
  const b = hash(xi + 1, yi);
  const c = hash(xi, yi + 1);
  const d = hash(xi + 1, yi + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}
function screen(amount: number, x: number, y: number, cell: number, angle: number) {
  if (amount <= 0.01) return 0;
  const u = (x * Math.cos(angle) + y * Math.sin(angle)) / cell;
  const v = (-x * Math.sin(angle) + y * Math.cos(angle)) / cell;
  const spot = (2 + Math.cos(2 * Math.PI * u) + Math.cos(2 * Math.PI * v)) / 4;
  return clamp01((amount - (1 - spot)) / 0.14 + 0.5);
}

/** Background mask (1 = background) by flood fill of near-white pixels from the image borders. */
function backgroundMask(lum: Uint8Array, w: number, h: number, threshold = 228) {
  const bg = new Uint8Array(w * h);
  const stack: number[] = [];
  const push = (i: number) => {
    if (!bg[i] && lum[i] >= threshold) {
      bg[i] = 1;
      stack.push(i);
    }
  };
  for (let x = 0; x < w; x++) {
    push(x);
    push((h - 1) * w + x);
  }
  for (let y = 0; y < h; y++) {
    push(y * w);
    push(y * w + w - 1);
  }
  while (stack.length) {
    const i = stack.pop()!;
    const x = i % w;
    if (x > 0) push(i - 1);
    if (x < w - 1) push(i + 1);
    if (i >= w) push(i - w);
    if (i < w * (h - 1)) push(i + w);
  }
  return bg;
}

export async function cutout(input: string, width: number, inkOnly = false) {
  const { data, info } = await sharp(input)
    .resize({ width, withoutEnlargement: true })
    .greyscale()
    .normalise()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const lum = new Uint8Array(data.buffer, data.byteOffset, w * h);
  const bg = backgroundMask(lum, w, h);
  // Soften the cut by one pixel so the edge is not jagged.
  const mask = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let s = 0;
      let n = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx;
          const yy = y + dy;
          if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
          s += bg[yy * w + xx] ? 0 : 1;
          n++;
        }
      }
      mask[y * w + x] = s / n;
    }
  }

  const cell = Math.max(3, Math.round(w / 70));
  const shift = Math.max(2, Math.round(w / 110));
  const plates = (x: number, y: number) => {
    const xi = Math.min(w - 1, Math.max(0, x));
    const yi = Math.min(h - 1, Math.max(0, y));
    const i = yi * w + xi;
    const l = lum[i] / 255;
    const m = mask[i];
    if (inkOnly) return { red: 0, black: m * clamp01(0.18 + (0.9 - l) / 0.8) };
    return {
      red: m * clamp01(0.42 + 0.58 * (1 - l)),
      black: m * clamp01((0.62 - l) / 0.5),
    };
  };

  const out = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const wear = valueNoise(x / 30, y / 30) * 0.6 + valueNoise(x / 7, y / 7) * 0.4;
      const keep = smoothstep(0.12, 0.22, wear) * (hash(x, y) < 0.025 ? 0.2 : 1);
      const k = screen(plates(x, y).black, x, y, cell, Math.PI / 4) * keep;
      const r = screen(plates(x - shift, y + shift).red, x, y, cell, Math.PI / 12) * keep * 0.95;
      // Black overprints red; alpha is the union of both inks.
      const a = 1 - (1 - k) * (1 - r);
      const o = (y * w + x) * 4;
      if (a <= 0.004) continue;
      for (let c = 0; c < 3; c++) {
        const v = (RED[c] * r * (1 - k) + BLACK[c] * k) / a;
        out[o + c] = Math.round(Math.max(0, Math.min(255, v)));
      }
      out[o + 3] = Math.round(a * 255);
    }
  }
  return sharp(out, { raw: { width: w, height: h, channels: 4 } }).trim({ threshold: 0 });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2);
  const inkOnly = args.includes("--ink");
  const [input, name, widthArg] = args.filter((a) => !a.startsWith("--"));
  if (!input || !name) {
    console.error("Usage: tsx scripts/images/cutout.mts <input> <output-name> [width=320]");
    process.exit(1);
  }
  const outDir = path.resolve(import.meta.dirname, "../../public/images/fragments");
  await mkdir(outDir, { recursive: true });
  const outFile = path.join(outDir, `${name}${inkOnly ? "-ink" : ""}.webp`);
  const pipeline = await cutout(input, widthArg ? Number(widthArg) : 320, inkOnly);
  const info = await pipeline.webp({ quality: 70, alphaQuality: 80, effort: 6 }).toFile(outFile);
  console.log(`${outFile} ${info.width}x${info.height} ${(info.size / 1024).toFixed(1)} KB`);
}
