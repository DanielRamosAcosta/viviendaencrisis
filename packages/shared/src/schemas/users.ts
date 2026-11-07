import { z } from "zod";

export const UserRole = z.enum(["user", "admin"]);
export type UserRole = z.infer<typeof UserRole>;

/**
 * Public representation of a user. Authentication is passwordless (magic link, Better Auth);
 * there is no password anywhere in the system.
 */
export const PublicUser = z.object({
  id: z.string(),
  email: z.email(),
  name: z.string(),
  role: UserRole,
  emailVerified: z.boolean(),
  banned: z.boolean(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export type PublicUser = z.infer<typeof PublicUser>;

/** POST /api/auth/sign-in/magic-link (Better Auth endpoint) body, validated client-side too. */
export const MagicLinkRequest = z.object({
  email: z.email().max(254),
  /**
   * Absolute URL on the web app to land on after verifying the link (e.g. "https://viviendaencrisis.com/account").
   * Better Auth resolves it against the API baseURL, so it must be absolute; its origin must be in trustedOrigins.
   */
  callbackURL: z.url().max(300).optional(),
  /** Absolute URL for failed/expired links; receives `?error=EXPIRED_TOKEN|INVALID_TOKEN|...`. */
  errorCallbackURL: z.url().max(300).optional(),
});
export type MagicLinkRequest = z.infer<typeof MagicLinkRequest>;

/** PATCH /api/users/me */
export const UpdateProfileInput = z.object({
  name: z.string().trim().min(2).max(60),
});
export type UpdateProfileInput = z.infer<typeof UpdateProfileInput>;

/** PATCH /api/admin/users/:id */
export const AdminUpdateUserInput = z
  .object({
    role: UserRole.optional(),
    banned: z.boolean().optional(),
    name: z.string().trim().min(2).max(60).optional(),
  })
  .refine((v) => Object.keys(v).length > 0, { message: "Nothing to update" });
export type AdminUpdateUserInput = z.infer<typeof AdminUpdateUserInput>;

/** GET /api/admin/users */
export const UserListQuery = z.object({
  q: z.string().max(80).optional(),
  role: UserRole.optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});
export type UserListQuery = z.infer<typeof UserListQuery>;

/** Current session as seen by the web app: GET /api/me */
export const SessionInfo = z.object({
  user: PublicUser,
  expiresAt: z.iso.datetime(),
});
export type SessionInfo = z.infer<typeof SessionInfo>;
