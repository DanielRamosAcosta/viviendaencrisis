// Copies the ETL geometries (data/processed/geometries) into public/geo so Next serves them as static,
// long-cacheable assets. Runs as `predev`/`prebuild`. Accepts the legacy Spanish file names as a fallback.
import { cpSync, existsSync, mkdirSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const source = join(here, "../../../data/processed/geometries");
const target = join(here, "../public/geo");

const FILES = [
  ["regions", "ccaa"],
  ["provinces", "provincias"],
  ["municipalities", "municipios"],
];

if (!existsSync(source)) {
  console.warn(`[copy-geo] ${source} not found: maps will render without geometries.`);
  process.exit(0);
}

mkdirSync(target, { recursive: true });
let copied = 0;
for (const [name, legacy] of FILES) {
  const from = [name, legacy].map((n) => join(source, `${n}.topojson`)).find((p) => existsSync(p));
  if (!from) {
    console.warn(`[copy-geo] missing ${name}.topojson`);
    continue;
  }
  cpSync(from, join(target, `${name}.topojson`));
  copied++;
}

const detailed = join(source, "municipalities");
if (existsSync(detailed)) {
  cpSync(detailed, join(target, "municipalities"), { recursive: true });
  copied += readdirSync(detailed).length;
}
console.log(`[copy-geo] ${copied} geometry files -> public/geo`);
