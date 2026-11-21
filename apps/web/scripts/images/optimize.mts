/**
 * Curate a raw image (assets/generated or a stock download) into apps/web/public/images as a resized WebP.
 * next/image then serves AVIF/WebP at the requested sizes at runtime.
 *
 * Usage: pnpm --filter @viviendaencrisis/web images:optimize <input> <output-name> [maxWidth=1200]
 */
import { mkdir } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const [input, outputName, maxWidthArg] = process.argv.slice(2) as (string | undefined)[];
if (!input || !outputName) {
  console.error("Usage: tsx scripts/images/optimize.mts <input> <output-name> [maxWidth]");
  process.exit(1);
}

const maxWidth = Number(maxWidthArg ?? 1200);
const outDir = path.resolve(import.meta.dirname, "../../public/images");
await mkdir(outDir, { recursive: true });
const outFile = path.join(outDir, `${outputName.replace(/\.[a-z]+$/i, "")}.webp`);

const info = await sharp(input)
  .resize({ width: maxWidth, withoutEnlargement: true })
  .webp({ quality: 74, effort: 6 })
  .toFile(outFile);

console.log(
  `${path.relative(process.cwd(), outFile)} ${info.width}x${info.height} ${(info.size / 1024).toFixed(0)} KB`,
);
