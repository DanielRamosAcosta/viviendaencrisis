"use server";

import type { GeoLevel } from "@viviendaencrisis/shared";
import { searchZones } from "./data";

export interface ZoneOption {
  code: string;
  name: string;
  level: GeoLevel;
}

/** Municipality search for the zone picker (keeps the API base URL server-side, no CORS). */
export async function searchMunicipalities(q: string): Promise<ZoneOption[]> {
  const query = q.trim();
  if (query.length < 2 || query.length > 80) return [];
  try {
    const zones = await searchZones(query, "municipality");
    return zones.slice(0, 20).map(({ code, name, level }) => ({ code, name, level }));
  } catch {
    return [];
  }
}
