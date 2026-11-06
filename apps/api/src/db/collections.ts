import type { Collection, ObjectId } from "mongodb";
import type { GeoLevel, PriceObservation } from "@viviendaencrisis/shared";
import { getDb } from "./client";

export interface GeoDoc {
  _id?: ObjectId;
  code: string;
  level: GeoLevel;
  name: string;
  parentCode: string | null;
  geometry: { type: "Polygon" | "MultiPolygon"; coordinates: unknown } | null;
  properties: { population?: number; populationYear?: number; areaKm2?: number };
}

export type PriceDoc = PriceObservation & { _id?: ObjectId };

/** Users, sessions, accounts and verification tokens are owned by Better Auth (collections: user, session, account, verification). */

export const geodata = (): Collection<GeoDoc> => getDb().collection<GeoDoc>("geodata");
export const priceSeries = (): Collection<PriceDoc> => getDb().collection<PriceDoc>("price_series");
