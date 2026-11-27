/**
 * Social card (opengraph-image.jpg / twitter-image.jpg): the printed "VIVIENDA EN CRISIS" lettering
 * on the left, a photomontage on the right (a red diagonal block, the raised fist repeated in rows,
 * the crowd along the bottom). Every source goes through the press first: the lettering through
 * print.mts, the fragments through cutout.mts. Never ships a raw generated image.
 *
 * Usage: tsx scripts/images/og.mts <og-source> <fist-source> <crowd-source>
 */
import path from "node:path";
import sharp from "sharp";
import { cutout } from "./cutout.mjs";
import { printTreatment } from "./print.mjs";

const [ogSource, fistSource, crowdSource] = process.argv.slice(2);
if (!ogSource || !fistSource || !crowdSource) {
  console.error("Usage: tsx scripts/images/og.mts <og-source> <fist-source> <crowd-source>");
  process.exit(1);
}
const W = 1200;
const H = 630;
const SPLIT = 620;

const printed = await (await printTreatment(ogSource, W)).png().toBuffer();
const lettering = await sharp(printed)
  .extract({ left: 0, top: 0, width: SPLIT, height: H })
  .toBuffer();
// The right half keeps the printed paper (grain and wear) but loses the original illustration.
const paper = await sharp(printed)
  .extract({ left: 0, top: 0, width: 24, height: 24 })
  .resize(W - SPLIT, H, { kernel: "nearest" })
  .blur(6)
  .toBuffer();

const blocks = Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" width="${W - SPLIT}" height="${H}">
    <polygon points="170,0 ${W - SPLIT},0 ${W - SPLIT},${H} 0,${H}" fill="#cc0000"/>
    <polygon points="120,0 170,0 0,${H} -50,${H}" fill="#1a1a1a"/>
  </svg>`,
);

const fist = await (await cutout(fistSource, 260, true)).resize({ height: 190 }).png().toBuffer();
const fistMeta = await sharp(fist).metadata();
const crowd = await (await cutout(crowdSource, 540)).png().toBuffer();
const crowdMeta = await sharp(crowd).metadata();

// One row of repeated fists, then rotated as a whole (Klutsis-style rhythm).
const step = fistMeta.width - 10;
const rowWidth = 1100;
const row = await sharp({
  create: { width: rowWidth, height: 230, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
})
  .composite(
    Array.from({ length: Math.ceil(rowWidth / step) }, (_, i) => ({
      input: fist,
      left: i * step,
      top: i % 2 ? 0 : 30,
    })),
  )
  .png()
  .toBuffer();
const rotatedRow = await sharp(row)
  .rotate(-28, { background: { r: 0, g: 0, b: 0, alpha: 0 } })
  .png()
  .toBuffer();
const rotatedMeta = await sharp(rotatedRow).metadata();
const montage = await sharp(paper)
  .composite([
    { input: blocks, left: 0, top: 0 },
    {
      input: await sharp(rotatedRow)
        .extract({
          left: Math.round((rotatedMeta.width - (W - SPLIT)) / 2),
          top: Math.round((rotatedMeta.height - H) / 2),
          width: W - SPLIT,
          height: H,
        })
        .toBuffer(),
      left: 0,
      top: 0,
    },
    {
      input: crowd,
      left: Math.round((W - SPLIT - crowdMeta.width) / 2) + 20,
      top: H - crowdMeta.height + 10,
    },
  ])
  .png()
  .toBuffer();

const out = path.resolve(import.meta.dirname, "../../src/app");
const card = sharp({ create: { width: W, height: H, channels: 3, background: "#f2e4c6" } })
  .composite([
    { input: lettering, left: 0, top: 0 },
    { input: montage, left: SPLIT, top: 0 },
  ])
  .jpeg({ quality: 82, mozjpeg: true });
const buffer = await card.toBuffer();
for (const name of ["opengraph-image.jpg", "twitter-image.jpg"]) {
  await sharp(buffer).toFile(path.join(out, name));
  console.log(`${name} ${(buffer.length / 1024).toFixed(0)} KB`);
}
