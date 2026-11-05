import type { Collection, ObjectId } from "mongodb";
import type { GeoLevel, PriceObservation, UserRole } from "@viviendaencrisis/shared";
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

export interface UserDoc {
  _id?: ObjectId;
  email: string; // lowercased, unique
  passwordHash: string;
  displayName: string;
  role: UserRole;
  emailVerified: boolean;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
  lastLoginAt?: Date;
}

export const geodata = (): Collection<GeoDoc> => getDb().collection<GeoDoc>("geodata");
export const priceSeries = (): Collection<PriceDoc> => getDb().collection<PriceDoc>("price_series");
export const users = (): Collection<UserDoc> => getDb().collection<UserDoc>("users");
