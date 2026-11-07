/**
 * Builds the contract TopoJSON files from the IGN municipal boundaries (EGRN, "Líneas límite
 * municipales", 2020-10-21 edition, redistributed by MIVAU as a Web Mercator shapefile).
 *
 * Outputs (WGS84 lon/lat, Canary Islands kept at their real position):
 *  - geometries/{regions,provinces,municipalities}.topojson: whole-Spain view, ~200 m tolerance.
 *    Provinces and regions are dissolved from the simplified municipalities, so borders match.
 *  - geometries/municipalities/{provinceCode}.topojson: one file per province, ~40 m tolerance.
 * Every file has a single object (regions | provinces | municipalities) and feature properties
 * exactly {code, name}; geometry ids are the contract codes.
 */
import { execFile } from "node:child_process";
import { createRequire } from "node:module";
import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";
import type { GeometryCollection, Topology } from "topojson-specification";
import { PROVINCES } from "../lib/territories.js";

const run = promisify(execFile);
const require = createRequire(import.meta.url);

export type GeometryLayer = "regions" | "provinces" | "municipalities";

export const OVERVIEW_TOLERANCE_M = 200;
export const DETAIL_TOLERANCE_M = 40;

/** mapshaper expression that maps a 2-digit province code to its contract region code. */
function regionExpression(): string {
  const map = Object.fromEntries(PROVINCES.map((p) => [p.code, `CA${p.region}`]));
  return `region=(${JSON.stringify(map)})[province]`;
}

/** Shared mapshaper import steps: reproject, keep INE municipalities, add code/province/region. */
function baseCommands(zipPath: string): string[] {
  return [
    "-i",
    zipPath,
    "-proj",
    "wgs84",
    "-filter",
    "/^\\d{5}$/.test(CodINE) && +CodINE.slice(0, 2) >= 1 && +CodINE.slice(0, 2) <= 52",
    "-each",
    "code=CodINE, province=CodINE.slice(0, 2)",
    "-each",
    regionExpression(),
    "-filter-fields",
    "code,province,region",
  ];
}

async function mapshaper(args: string[]): Promise<void> {
  const bin = path.join(
    path.dirname(require.resolve("mapshaper/package.json")),
    "bin",
    "mapshaper",
  );
  await run(process.execPath, ["--max-old-space-size=4096", bin, "-quiet", ...args], {
    maxBuffer: 64 * 1024 * 1024,
  });
}

/**
 * Renames the single object of a mapshaper TopoJSON to `layer`, keeps only features whose code
 * is in `names`, and sets properties to exactly {code, name}.
 */
export function finalizeTopology(
  topology: Topology,
  layer: GeometryLayer,
  names: Map<string, string>,
  codeField: "code" | "province" | "region",
): { topology: Topology; codes: string[]; dropped: string[] } {
  const [source] = Object.values(topology.objects) as GeometryCollection[];
  const codes: string[] = [];
  const dropped: string[] = [];
  const geometries = source.geometries.flatMap((g) => {
    const code = String((g.properties as Record<string, unknown> | undefined)?.[codeField] ?? "");
    const name = names.get(code);
    if (!name) {
      dropped.push(code);
      return [];
    }
    codes.push(code);
    return [{ ...g, id: code, properties: { code, name } }];
  });
  const out: Topology = {
    ...topology,
    objects: { [layer]: { type: "GeometryCollection", geometries } as GeometryCollection },
  };
  return { topology: out, codes, dropped };
}

export interface GeometryBuildResult {
  files: Record<string, { features: number; bytes: number; dropped: string[] }>;
}

/** Runs mapshaper twice (overview + per-province detail) and writes the final TopoJSON files. */
export async function buildGeometries(
  zipPath: string,
  workDir: string,
  outDir: string,
  names: {
    region: Map<string, string>;
    province: Map<string, string>;
    municipality: Map<string, string>;
  },
): Promise<GeometryBuildResult> {
  await rm(workDir, { recursive: true, force: true });
  await mkdir(path.join(workDir, "detail"), { recursive: true });
  await mkdir(path.join(outDir, "municipalities"), { recursive: true });

  await mapshaper([
    ...baseCommands(zipPath),
    "-simplify",
    `interval=${OVERVIEW_TOLERANCE_M}`,
    "keep-shapes",
    "-o",
    path.join(workDir, "municipalities.json"),
    "format=topojson",
    "quantization=20000",
    "-dissolve",
    "province",
    "copy-fields=region",
    "-o",
    path.join(workDir, "provinces.json"),
    "format=topojson",
    "quantization=20000",
    "-dissolve",
    "region",
    "-o",
    path.join(workDir, "regions.json"),
    "format=topojson",
    "quantization=20000",
  ]);
  await mapshaper([
    ...baseCommands(zipPath),
    "-simplify",
    `interval=${DETAIL_TOLERANCE_M}`,
    "keep-shapes",
    "-split",
    "province",
    "-o",
    path.join(workDir, "detail") + path.sep,
    "format=topojson",
    "singles",
    "quantization=100000",
  ]);

  const files: GeometryBuildResult["files"] = {};
  const finalize = async (
    src: string,
    dest: string,
    layer: GeometryLayer,
    nameMap: Map<string, string>,
    field: "code" | "province" | "region",
  ) => {
    const topo = JSON.parse(await readFile(src, "utf8")) as Topology;
    const { topology, codes, dropped } = finalizeTopology(topo, layer, nameMap, field);
    const json = JSON.stringify(topology);
    await writeFile(dest, json);
    files[path.relative(outDir, dest)] = {
      features: codes.length,
      bytes: Buffer.byteLength(json),
      dropped,
    };
  };

  await finalize(
    path.join(workDir, "regions.json"),
    path.join(outDir, "regions.topojson"),
    "regions",
    names.region,
    "region",
  );
  await finalize(
    path.join(workDir, "provinces.json"),
    path.join(outDir, "provinces.topojson"),
    "provinces",
    names.province,
    "province",
  );
  await finalize(
    path.join(workDir, "municipalities.json"),
    path.join(outDir, "municipalities.topojson"),
    "municipalities",
    names.municipality,
    "code",
  );
  for (const f of (await readdir(path.join(workDir, "detail")))
    .filter((x) => x.endsWith(".json"))
    .sort()) {
    const province = path.basename(f, ".json");
    await finalize(
      path.join(workDir, "detail", f),
      path.join(outDir, "municipalities", `${province}.topojson`),
      "municipalities",
      names.municipality,
      "code",
    );
  }
  return { files };
}
