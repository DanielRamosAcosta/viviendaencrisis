import type { GeoZone } from "@viviendaencrisis/shared";
import type { ZoneOption } from "./actions";
import { getZone } from "./data";

const toOption = ({ code, name, level }: GeoZone): ZoneOption => ({ code, name, level });

/** Resolves codes to zones keeping URL order; codes outside the picker list (municipalities) are looked up. Unknown codes are dropped. */
export async function resolveZones(codes: string[], known: GeoZone[]): Promise<ZoneOption[]> {
  const byCode = new Map(known.map((z) => [z.code, z]));
  const zones = await Promise.all(
    codes.map(async (code) => byCode.get(code) ?? (await getZone(code))),
  );
  return zones.filter((z): z is GeoZone => z != null).map(toOption);
}

/** Zone options grouped for the picker: Spain, regions, provinces (already ordered by the API). */
export const pickerOptions = (zones: GeoZone[]): ZoneOption[] => zones.map(toOption);
