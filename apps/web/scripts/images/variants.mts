/**
 * Build-time image optimization (runs in `prebuild`/`predev`, hence also in the Docker build stage):
 * every curated image in public/images (recursively) is encoded as AVIF and WebP at each next/image srcset width into
 * public/_img/<name>-<width>.<format>, which src/lib/images/loader.ts points next/image at. The server
 * never encodes images at runtime, so a cold container serves them as plain static files.
 *
 * Incremental: a variant is re-encoded only when its source is newer. New images dropped into
 * public/images (e.g. by images:optimize) are picked up automatically.
 */
import { mkdir, readdir, stat } from "node:fs/promises";
import { availableParallelism } from "node:os";
import path from "node:path";
import sharp, { type Sharp } from "sharp";
import { DEVICE_SIZES, IMAGE_SIZES } from "../../src/lib/images/sizes";

const publicDir = path.resolve(import.meta.dirname, "../../public");
const srcDir = path.join(publicDir, "images");
const outDir = path.join(publicDir, "_img");
const widths = [...new Set([...IMAGE_SIZES, ...DEVICE_SIZES])].sort((a, b) => a - b);
const ENCODERS = {
  avif: (img: Sharp) => img.avif({ quality: 55, effort: 4 }),
  webp: (img: Sharp) => img.webp({ quality: 72, effort: 5 }),
} as const;

await mkdir(outDir, { recursive: true });
// Recursive (e.g. public/images/fragments). Variants are flat because the loader only sees the file
// name of the hashed static import, so names must be unique across subfolders.
const sources = (await readdir(srcDir, { recursive: true })).filter((f) =>
  /\.(avif|webp|png|jpe?g)$/i.test(f),
);
const byName = new Map<string, string>();
for (const file of sources) {
  const name = path.basename(file).replace(/\.[a-z]+$/i, "");
  const clash = byName.get(name);
  if (clash) throw new Error(`[images] duplicate image name "${name}": ${clash} and ${file}`);
  byName.set(name, file);
}

const jobs: (() => Promise<boolean>)[] = [];
for (const [name, file] of byName) {
  const input = path.join(srcDir, file);
  const { mtimeMs } = await stat(input);
  for (const width of widths) {
    for (const [format, encode] of Object.entries(ENCODERS)) {
      const output = path.join(outDir, `${name}-${width}.${format}`);
      jobs.push(async () => {
        const existing = await stat(output).catch(() => null);
        if (existing && existing.mtimeMs >= mtimeMs) return false;
        // withoutEnlargement: widths above the source width get the source size (same URL contract).
        await encode(sharp(input).resize({ width, withoutEnlargement: true })).toFile(output);
        return true;
      });
    }
  }
}

const started = performance.now();
let encoded = 0;
const queue = [...jobs];
await Promise.all(
  Array.from({ length: Math.max(1, Math.min(4, availableParallelism())) }, async () => {
    for (let job = queue.shift(); job; job = queue.shift()) if (await job()) encoded++;
  }),
);
console.log(
  `[images] ${sources.length} sources × ${widths.length} widths × 2 formats: ${encoded} encoded, ` +
    `${jobs.length - encoded} up to date (${((performance.now() - started) / 1000).toFixed(1)}s)`,
);
