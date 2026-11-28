/**
 * Curate a raw image (assets/generated or a stock download) into apps/web/public/images as a resized WebP.
 * The build (scripts/images/variants.mts) then encodes it as AVIF/WebP at every srcset width.
 *
 * Anything listed as AI-generated in assets/CREDITS.json ALWAYS gets the print treatment (the flag is
 * forced): a raw generated image never reaches the site. With --print, the image gets the site's "same press" treatment (two-ink halftone, misregistration,
 * worn paper; see print.mts). Every illustration on the site uses it; the originals stay out of public/.
 *
 * Usage: pnpm --filter @viviendaencrisis/web images:optimize <input> <output-name> [maxWidth=1200] [--print]
 *        [--out=<file>]   write to an explicit path (e.g. src/app/opengraph-image.jpg) instead of public/images
 */
import { mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { printTreatment } from "./print.mjs";

const args = process.argv.slice(2);
const flags = new Set(args.filter((a) => a.startsWith("--")));
const [input, outputName, maxWidthArg] = args.filter((a) => !a.startsWith("--"));
if (!input || !outputName) {
  console.error(
    "Usage: tsx scripts/images/optimize.mts <input> <output-name> [maxWidth] [--print] [--out=<file>]",
  );
  process.exit(1);
}

const maxWidth = maxWidthArg ? Number(maxWidthArg) : 1200;
const outArg = args.find((a) => a.startsWith("--out="))?.slice("--out=".length);
const outDir = path.resolve(import.meta.dirname, "../../public/images");
const outFile = outArg
  ? path.resolve(outArg)
  : path.join(outDir, `${outputName.replace(/\.[a-z]+$/i, "")}.webp`);
await mkdir(path.dirname(outFile), { recursive: true });

// AI-generated outputs are printed whether or not --print was passed.
const repoRoot = path.resolve(import.meta.dirname, "../../../..");
const credits = JSON.parse(await readFile(path.join(repoRoot, "assets/CREDITS.json"), "utf8")) as {
  file: string;
  variants?: string[];
  aiGenerated: boolean;
}[];
const outRel = path.relative(repoRoot, outFile);
const aiGenerated = credits.some(
  (c) => c.aiGenerated && (c.file === outRel || c.variants?.includes(outRel)),
);
if (aiGenerated && !flags.has("--print")) {
  console.warn(`${outRel} is AI-generated (assets/CREDITS.json): applying the print treatment.`);
}
const print = aiGenerated || flags.has("--print");

// Read first, so an output that overwrites the input (re-printing a curated file) is safe.
const source = await readFile(input);
const pipeline = print
  ? await printTreatment(source, maxWidth)
  : sharp(source).resize({ width: maxWidth, withoutEnlargement: true });
const encoded = outFile.endsWith(".jpg")
  ? pipeline.jpeg({ quality: 82, mozjpeg: true })
  : pipeline.webp({ quality: 72, effort: 6 });
const info = await encoded.toFile(outFile);

console.log(
  `${path.relative(process.cwd(), outFile)} ${info.width}x${info.height} ${(info.size / 1024).toFixed(0)} KB`,
);
