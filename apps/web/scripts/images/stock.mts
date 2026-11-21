/**
 * Fetch stock imagery with proper attribution into assets/stock and register it in assets/CREDITS.json.
 *
 *   tsx scripts/images/stock.mts unsplash <photo-id | "search terms"> <name>
 *   tsx scripts/images/stock.mts commons "File:Some_file.jpg" <name>
 *
 * Unsplash: key read from ~/.secrets/environment/UNSPLASH_API_ACCESS_KEY (never printed). Follows the API
 * guidelines: hotlink-free local copy is allowed for this use, the download endpoint is triggered, and the
 * photographer + Unsplash attribution (with utm params) is stored.
 *
 * Wikimedia Commons: no key. Only public-domain works are accepted, and only by authors who died before 1946
 * (Spanish law: life + 80 years for authors deceased before 7 Dec 1987), e.g. El Lissitzky, Popova, Klutsis,
 * Mayakovsky. Rodchenko (†1956) and Stepanova (†1958) are NOT public domain in Spain and are rejected.
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "../../../..");
const STOCK_DIR = path.join(ROOT, "assets/stock");
const CREDITS = path.join(ROOT, "assets/CREDITS.json");
const UA = "viviendaencrisis-stock-script/1.0 (open data thesis project)";
const UTM = "utm_source=vivienda_en_crisis&utm_medium=referral";

/** Authors whose works are public domain in Spain (died before 1946). */
const PD_AUTHORS = ["lissitzky", "popova", "klutsis", "mayakovsky", "malevich"];
/** Explicitly rejected (still protected in Spain). */
const PROTECTED_AUTHORS = ["rodchenko", "stepanova"];

export interface Credit {
  file: string;
  title: string;
  author: string;
  sourceUrl: string;
  license: string;
  aiGenerated: boolean;
  notes?: string;
}

async function addCredit(credit: Credit) {
  const list = JSON.parse(await readFile(CREDITS, "utf8").catch(() => "[]")) as Credit[];
  const next = [...list.filter((c) => c.file !== credit.file), credit];
  await writeFile(CREDITS, `${JSON.stringify(next, null, 2)}\n`);
}

async function download(url: string, file: string, headers: Record<string, string> = {}) {
  const res = await fetch(url, { headers: { "User-Agent": UA, ...headers } });
  if (!res.ok) throw new Error(`Download failed ${res.status} ${url}`);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, Buffer.from(await res.arrayBuffer()));
}

interface UnsplashPhoto {
  alt_description: string | null;
  description: string | null;
  urls: { raw: string };
  links: { html: string; download_location: string };
  user: { name: string; links: { html: string } };
}

interface CommonsImageInfo {
  thumburl: string;
  descriptionurl: string;
  extmetadata: Partial<Record<string, { value: string }>>;
}

interface CommonsResponse {
  query?: { pages?: Record<string, { imageinfo?: CommonsImageInfo[] }> };
}

async function unsplash(query: string, name: string) {
  const keyFile = path.join(os.homedir(), ".secrets/environment/UNSPLASH_API_ACCESS_KEY");
  const key = (await readFile(keyFile, "utf8")).trim();
  const auth = { Authorization: `Client-ID ${key}`, "Accept-Version": "v1" };
  const api = (p: string) =>
    fetch(`https://api.unsplash.com${p}`, { headers: { ...auth, "User-Agent": UA } });

  const isId = /^[A-Za-z0-9_-]{8,14}$/.test(query) && !query.includes(" ");
  const res = isId
    ? await api(`/photos/${query}`)
    : await api(
        `/search/photos?per_page=1&orientation=landscape&query=${encodeURIComponent(query)}`,
      );
  if (!res.ok) throw new Error(`Unsplash API ${res.status}`);
  const photo = isId
    ? ((await res.json()) as UnsplashPhoto)
    : ((await res.json()) as { results: (UnsplashPhoto | undefined)[] }).results[0];
  if (!photo) throw new Error("No Unsplash result");

  // Guideline: trigger the download endpoint whenever a photo is used.
  const downloadLocation = new URL(photo.links.download_location);
  await api(downloadLocation.pathname + downloadLocation.search);

  const file = path.join(STOCK_DIR, `${name}.jpg`);
  await download(`${photo.urls.raw}&w=1600&fm=jpg&q=80`, file);
  await addCredit({
    file: path.relative(ROOT, file),
    title: photo.alt_description ?? photo.description ?? name,
    author: `${photo.user.name} (${photo.user.links.html}?${UTM})`,
    sourceUrl: `${photo.links.html}?${UTM}`,
    license: "Unsplash License (https://unsplash.com/license)",
    aiGenerated: false,
  });
  console.log(`Saved ${path.relative(ROOT, file)} — Photo by ${photo.user.name} on Unsplash`);
}

async function commons(title: string, name: string) {
  const url =
    "https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=1600&titles=" +
    encodeURIComponent(title);
  const res = await fetch(url, { headers: { "User-Agent": UA } });
  const pages = ((await res.json()) as CommonsResponse).query?.pages ?? {};
  const info = Object.values(pages)[0]?.imageinfo?.[0];
  if (!info) throw new Error(`Not found on Commons: ${title}`);
  const meta = info.extmetadata;
  const strip = (s?: string) => (s ?? "").replace(/<[^>]+>/g, "").trim();
  const license = strip(meta.LicenseShortName?.value);
  const artist = strip(meta.Artist?.value);
  const lower = artist.toLowerCase();

  if (PROTECTED_AUTHORS.some((a) => lower.includes(a)))
    throw new Error(`${artist} is not public domain in Spain`);
  if (!/public domain|pd/i.test(license))
    throw new Error(`License is not public domain: ${license}`);
  if (!PD_AUTHORS.some((a) => lower.includes(a))) {
    throw new Error(
      `Author "${artist}" not in the public-domain allowlist; verify death date (< 1946) first`,
    );
  }

  const ext = path.extname(new URL(info.thumburl).pathname) || ".jpg";
  const file = path.join(STOCK_DIR, `${name}${ext}`);
  await download(info.thumburl, file);
  await addCredit({
    file: path.relative(ROOT, file),
    title: strip(meta.ObjectName?.value) || title.replace(/^File:/, ""),
    author: artist,
    sourceUrl: info.descriptionurl,
    license: `${license} (public domain in Spain: author died more than 80 years ago)`,
    aiGenerated: false,
  });
  console.log(`Saved ${path.relative(ROOT, file)} — ${artist}, ${license}`);
}

const [provider, query, name] = process.argv.slice(2) as (string | undefined)[];
if (!provider || !query || !name) {
  console.error(
    'Usage: tsx scripts/images/stock.mts <unsplash|commons> <id|query|"File:..."> <name>',
  );
  process.exit(1);
}
await (provider === "unsplash" ? unsplash(query, name) : commons(query, name));
