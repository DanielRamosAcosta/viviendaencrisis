import { z } from "zod";
import { PublicUser } from "./users";

/** Error envelope for every non-2xx API response. */
export const ApiError = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    details: z.unknown().optional(),
  }),
});
export type ApiError = z.infer<typeof ApiError>;

export const Paginated = <T extends z.ZodTypeAny>(item: T) =>
  z.object({
    items: z.array(item),
    page: z.number().int(),
    pageSize: z.number().int(),
    total: z.number().int(),
  });

export const UserPage = Paginated(PublicUser);
export type UserPage = z.infer<typeof UserPage>;

export const AdminStats = z.object({
  users: z.object({ total: z.number(), admins: z.number(), active: z.number(), last7d: z.number() }),
  data: z.object({ zones: z.number(), observations: z.number(), lastLoadAt: z.iso.datetime().nullable() }),
});
export type AdminStats = z.infer<typeof AdminStats>;

/**
 * REST contract (all under the API base URL, JSON):
 *
 * Public
 *  GET    /api/health                      -> { status: "ok", db: "ok"|"down" }
 *  GET    /api/geo                          GeoListQuery      -> GeoZone[]
 *  GET    /api/geo/locate                   GeoLocateQuery    -> GeoZone | 404
 *  GET    /api/geo/:code                                      -> GeoZone | 404
 *  GET    /api/prices/meta                                    -> PricesMeta
 *  GET    /api/prices/series                SeriesQuery       -> Series[]
 *  GET    /api/prices/snapshot              SnapshotQuery     -> Snapshot
 *  GET    /api/prices/affordability         AffordabilityQuery-> AffordabilityItem[]
 *  GET    /api/prices/export.csv            SeriesQuery       -> text/csv (open data download)
 *
 * Auth
 *  POST   /api/auth/register                RegisterInput     -> 201 AuthResponse
 *  POST   /api/auth/login                   LoginInput        -> AuthResponse
 *  GET    /api/auth/me              [user]                    -> PublicUser
 *
 * Users
 *  PATCH  /api/users/me             [user]  UpdateProfileInput-> PublicUser
 *  DELETE /api/users/me             [user]                    -> 204
 *  GET    /api/users                [admin] UserListQuery     -> UserPage
 *  GET    /api/users/:id            [admin]                   -> PublicUser
 *  PATCH  /api/users/:id            [admin] AdminUpdateUserInput -> PublicUser
 *  DELETE /api/users/:id            [admin]                   -> 204
 *  GET    /api/admin/stats          [admin]                   -> AdminStats
 *
 * Auth header: `Authorization: Bearer <jwt>` (HS256, 8h expiry, claims = JwtClaims).
 */
export const API_ROUTES = {
  health: "/api/health",
  geo: "/api/geo",
  geoLocate: "/api/geo/locate",
  pricesMeta: "/api/prices/meta",
  pricesSeries: "/api/prices/series",
  pricesSnapshot: "/api/prices/snapshot",
  pricesAffordability: "/api/prices/affordability",
  pricesExport: "/api/prices/export.csv",
  authRegister: "/api/auth/register",
  authLogin: "/api/auth/login",
  authMe: "/api/auth/me",
  usersMe: "/api/users/me",
  users: "/api/users",
  adminStats: "/api/admin/stats",
} as const;
