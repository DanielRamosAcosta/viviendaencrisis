import type { Filter, FindOptions } from "mongodb";
import type { GeoLevel, GeoListQuery, GeoZone } from "@viviendaencrisis/shared";
import { geodata, type GeoDoc } from "../../db/collections";

/** Geometry is never returned: maps use the static TopoJSON files. */
const projection = { _id: 0, code: 1, level: 1, name: 1, parentCode: 1, properties: 1 } as const;
const SEARCH_LIMIT = 50;

const ACCENTS: Record<string, string> = {
  a: "aáàâä",
  e: "eéèêë",
  i: "iíìîï",
  o: "oóòôö",
  u: "uúùûü",
  n: "nñ",
  c: "cç",
};

/** Case/accent-insensitive "contains" regex; user input is escaped so it is matched literally. */
export const accentInsensitive = (q: string) =>
  new RegExp(
    q
      .normalize("NFD")
      .replace(/\p{Diacritic}/gu, "")
      .toLowerCase()
      .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
      .replace(/[aeiounc]/g, (ch) => `[${ACCENTS[ch]}]`),
    "i",
  );

/** Names and codes of the zones of a level (optionally under a parent), used by the prices services. */
export const zoneNames = async (filter: Filter<GeoDoc>) =>
  new Map(
    (
      await geodata()
        .find(filter, { projection: { _id: 0, code: 1, name: 1 } })
        .toArray()
    ).map((z) => [z.code, z.name]),
  );

export const listZones = ({ level, parent, q }: GeoListQuery) => {
  const filter: Filter<GeoDoc> = {};
  if (level) filter.level = level;
  if (parent) filter.parentCode = parent;
  if (q) filter.name = accentInsensitive(q);
  const options: FindOptions = q
    ? { projection, sort: { "properties.population": -1, code: 1 }, limit: SEARCH_LIMIT }
    : { projection, sort: { code: 1 } };
  return geodata().find(filter, options).toArray() as Promise<GeoZone[]>;
};

export const getZone = (code: string) =>
  geodata().findOne({ code }, { projection }) as Promise<GeoZone | null>;

export const locateZone = (lat: number, lng: number, level: GeoLevel) =>
  geodata().findOne(
    {
      level,
      geometry: { $geoIntersects: { $geometry: { type: "Point", coordinates: [lng, lat] } } },
    },
    { projection },
  ) as Promise<GeoZone | null>;
