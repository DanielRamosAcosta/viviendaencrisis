import { fileURLToPath } from "node:url";
import path from "node:path";

const here = path.dirname(fileURLToPath(import.meta.url));

/** Monorepo root (apps/etl/src/lib -> ../../../..). */
export const REPO_ROOT = path.resolve(here, "../../../..");
export const DATA_DIR = path.join(REPO_ROOT, "data");
export const RAW_DIR = path.join(DATA_DIR, "raw");
export const PROCESSED_DIR = path.join(DATA_DIR, "processed");
export const GEOMETRIES_DIR = path.join(PROCESSED_DIR, "geometries");
export const ETL_ROOT = path.resolve(here, "../..");
