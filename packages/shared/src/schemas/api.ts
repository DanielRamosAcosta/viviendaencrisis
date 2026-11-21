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

export const Paginated = <T extends z.ZodType>(item: T) =>
  z.object({
    items: z.array(item),
    page: z.number().int(),
    pageSize: z.number().int(),
    total: z.number().int(),
  });

export const UserPage = Paginated(PublicUser);
export type UserPage = z.infer<typeof UserPage>;

export const AdminStats = z.object({
  users: z.object({
    total: z.number(),
    admins: z.number(),
    banned: z.number(),
    last7d: z.number(),
  }),
  data: z.object({
    zones: z.number(),
    observations: z.number(),
    lastLoadAt: z.iso.datetime().nullable(),
  }),
});
export type AdminStats = z.infer<typeof AdminStats>;

/**
 * REST contract (all under the API base URL https://api.viviendaencrisis.com, JSON):
 *
 * Public
 *  GET    /api/health                       -> { status: "ok", db: "ok"|"down" }
 *  GET    /api/geo                           GeoListQuery       -> GeoZone[]
 *  GET    /api/geo/locate                    GeoLocateQuery     -> GeoZone | 404
 *  GET    /api/geo/:code                                        -> GeoZone | 404
 *  GET    /api/prices/meta                                      -> PricesMeta
 *  GET    /api/prices/series                 SeriesQuery        -> Series[]
 *  GET    /api/prices/snapshot               SnapshotQuery      -> Snapshot
 *  GET    /api/prices/affordability          AffordabilityQuery -> AffordabilityItem[]
 *  GET    /api/prices/export.csv             SeriesQuery        -> text/csv (open data download)
 *  GET    /api/prices/tension                TensionQuery       -> Tension (Ley 12/2023 approximation)
 *  GET    /api/prices/affordability/series   AffordabilitySeriesQuery -> AffordabilitySeries[]
 *
 * Auth (Better Auth, passwordless magic link, mounted at /api/auth/*)
 *  POST   /api/auth/sign-in/magic-link       MagicLinkRequest   -> 200 (email sent)
 *  GET    /api/auth/magic-link/verify?token=...                 -> sets session cookie, redirects to callbackURL
 *  POST   /api/auth/sign-out                                    -> clears session
 *  Session cookie: httpOnly, Secure, SameSite=Lax, Domain=.viviendaencrisis.com (shared with the web app).
 *
 * Current user                    [session]
 *  GET    /api/me                                               -> SessionInfo | 401
 *  PATCH  /api/users/me                      UpdateProfileInput -> PublicUser
 *  DELETE /api/users/me                                         -> 204 (account + sessions deleted)
 *
 * Administration                  [session + role admin]
 *  GET    /api/admin/users                   UserListQuery      -> UserPage
 *  GET    /api/admin/users/:id                                  -> PublicUser
 *  PATCH  /api/admin/users/:id               AdminUpdateUserInput -> PublicUser
 *         (grant/revoke admin, ban/unban; 409 "last_admin" when removing the last admin,
 *          409 "self_demotion" when an admin removes their own role)
 *  DELETE /api/admin/users/:id                                  -> 204
 *  GET    /api/admin/stats                                      -> AdminStats
 *
 * Errors: every non-2xx response uses the ApiError envelope.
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
  pricesTension: "/api/prices/tension",
  pricesAffordabilitySeries: "/api/prices/affordability/series",
  authMagicLink: "/api/auth/sign-in/magic-link",
  authSignOut: "/api/auth/sign-out",
  me: "/api/me",
  usersMe: "/api/users/me",
  adminUsers: "/api/admin/users",
  adminStats: "/api/admin/stats",
} as const;
