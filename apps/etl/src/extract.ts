/**
 * EXTRACT: downloads every raw source into data/raw/ and records download metadata
 * (date, size, sha256) in data/raw/_downloads.json. Existing files are reused unless
 * --force is passed.
 */
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { RAW_DIR } from "./lib/paths.js";
import { RAW_SOURCES } from "./sources.js";

const UA = "viviendaencrisis-etl/0.1 (open data research; +https://github.com)";
const force = process.argv.includes("--force");

interface DownloadInfo {
  url: string;
  file: string;
  downloadedAt: string;
  bytes: number;
  sha256: string;
}

async function download(url: string, attempts = 3): Promise<Buffer> {
  let lastErr: unknown;
  for (let i = 1; i <= attempts; i++) {
    try {
      const res = await fetch(url, { headers: { "User-Agent": UA } });
      if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
      const buf = Buffer.from(await res.arrayBuffer());
      // INE answers 200 with a JSON status message when the volume limit is exceeded.
      if (buf.length < 200 && buf.toString("utf8").includes('"status"'))
        throw new Error(`INE refused request: ${buf.toString("utf8")}`);
      return buf;
    } catch (err) {
      lastErr = err;
      console.warn(`  attempt ${i}/${attempts} failed: ${(err as Error).message}`);
      await new Promise((r) => setTimeout(r, 2000 * i));
    }
  }
  throw lastErr;
}

async function main() {
  await mkdir(RAW_DIR, { recursive: true });
  const logPath = path.join(RAW_DIR, "_downloads.json");
  const log: Record<string, DownloadInfo> = existsSync(logPath)
    ? JSON.parse(await readFile(logPath, "utf8"))
    : {};
  const failures: string[] = [];

  for (const src of RAW_SOURCES) {
    const dest = path.join(RAW_DIR, src.file);
    if (!force && existsSync(dest) && log[src.id]) {
      console.log(`= ${src.id} (cached, ${(await stat(dest)).size} bytes)`);
      continue;
    }
    console.log(`↓ ${src.id} <- ${src.url}`);
    try {
      const buf = await download(src.url);
      await mkdir(path.dirname(dest), { recursive: true });
      await writeFile(dest, buf);
      log[src.id] = {
        url: src.url,
        file: src.file,
        downloadedAt: new Date().toISOString(),
        bytes: buf.length,
        sha256: createHash("sha256").update(buf).digest("hex"),
      };
      console.log(`  ok ${buf.length} bytes`);
    } catch (err) {
      failures.push(src.id);
      console.error(`  FAILED ${src.id}: ${(err as Error).message}`);
    }
  }
  await writeFile(logPath, JSON.stringify(log, null, 2));
  if (failures.length) {
    console.error(`Extract finished with failures: ${failures.join(", ")}`);
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
