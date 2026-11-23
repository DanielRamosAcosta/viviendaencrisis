import { API_ROUTES, GeoZone } from "@viviendaencrisis/shared";
import { api } from "@/lib/api";

/** Region (CAxx) containing a point. Loaded on demand so the landing bundle does not ship the schemas. */
export const locateRegion = (lat: number, lng: number) =>
  api(API_ROUTES.geoLocate, GeoZone, { query: { lat, lng, level: "region" } });
