/**
 * "Same press" treatment for every illustration: the image is separated into two inks (agitprop red
 * and printer's black), each plate is screened as a coarse amplitude-modulated halftone at its own angle,
 * the red plate is printed slightly off register, and ink drops out where the (procedural) paper is worn.
 * Everything runs once at build/curation time on raw pixels; the site only serves the result.
 */
import sharp from "sharp";

const PAPER = [242, 228, 198] as const; // newsprint cream, a touch lighter than --color-cream
const RED = [204, 0, 0] as const; // --color-red
const BLACK = [26, 26, 26] as const; // --color-black

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smoothstep = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const hash = (x: number, y: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
/** Smooth value noise in [0, 1]. */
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

/** Halftone dot coverage (0–1, anti-aliased) of an ink amount at a pixel, for a screen of `cell` px at `angle`. */
function screen(amount: number, x: number, y: number, cell: number, angle: number) {
  if (amount <= 0.01) return 0;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const u = (x * cos + y * sin) / cell;
  const v = (-x * sin + y * cos) / cell;
  const spot = (2 + Math.cos(2 * Math.PI * u) + Math.cos(2 * Math.PI * v)) / 4;
  return clamp01((amount - (1 - spot)) / 0.14 + 0.5);
}

export interface PrintOptions {
  /** Halftone cell in px; defaults to ~1/110 of the width (a coarse poster screen). */
  cell?: number;
}

/** Returns a sharp pipeline with the printed version of `input` resized to `width`. */
export async function printTreatment(
  input: string | Buffer,
  width: number,
  opts: PrintOptions = {},
) {
  const { data, info } = await sharp(input)
    .resize({ width, withoutEnlargement: true })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const cell = opts.cell ?? Math.max(4, Math.round(w / 110));
  const shift = Math.max(1, Math.round(w / 500)); // red plate off register by ~1–2 px once displayed
  const out = Buffer.alloc(w * h * 3);

  const plates = (x: number, y: number) => {
    const xi = Math.min(w - 1, Math.max(0, x));
    const yi = Math.min(h - 1, Math.max(0, y));
    const i = (yi * w + xi) * 3;
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const max = Math.max(r, g, b);
    const black = clamp01((1 - max / 255 - 0.07) / 0.85);
    const red = clamp01(((r - Math.max(g, b)) / 255 - 0.12) / 0.55);
    return { black, red };
  };

  const edge = 0.045 * Math.min(w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const wear = valueNoise(x / 42, y / 42) * 0.6 + valueNoise(x / 9, y / 9) * 0.4;
      const fine = hash(x, y);
      // Ink dropouts on worn patches and isolated specks; edges fade as on a well-handled poster.
      const border = Math.min(x, y, w - 1 - x, h - 1 - y);
      const fade = 0.6 + 0.4 * smoothstep(0, edge, border + (wear - 0.5) * edge);
      const keep = smoothstep(0.13, 0.24, wear) * (fine < 0.03 ? 0.2 : 1) * fade * 0.94;

      const k = screen(plates(x, y).black, x, y, cell, Math.PI / 4) * keep;
      const rd = screen(plates(x - shift, y + shift).red, x, y, cell, Math.PI / 12) * keep;

      const grain = 1 + (hash(x >> 1, y >> 1) - 0.5) * 0.04 + (wear - 0.5) * 0.06;
      const o = (y * w + x) * 3;
      for (let c = 0; c < 3; c++) {
        const paper = PAPER[c] * grain;
        const v = paper * (1 - rd * (1 - RED[c] / 255)) * (1 - k * (1 - BLACK[c] / 255));
        out[o + c] = Math.max(0, Math.min(255, Math.round(v)));
      }
    }
  }
  return sharp(out, { raw: { width: w, height: h, channels: 3 } });
}
