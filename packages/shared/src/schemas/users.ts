import { z } from "zod";

export const UserRole = z.enum(["user", "admin"]);
export type UserRole = z.infer<typeof UserRole>;

/** Public representation of a user (never includes password hash). */
export const PublicUser = z.object({
  id: z.string(),
  email: z.email(),
  displayName: z.string(),
  role: UserRole,
  emailVerified: z.boolean(),
  active: z.boolean(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export type PublicUser = z.infer<typeof PublicUser>;

export const Password = z
  .string()
  .min(10, "Mínimo 10 caracteres")
  .max(128)
  .regex(/[A-Za-z]/, "Debe contener letras")
  .regex(/\d/, "Debe contener números");

export const RegisterInput = z.object({
  email: z.email().max(254),
  password: Password,
  displayName: z.string().trim().min(2).max(60),
});
export type RegisterInput = z.infer<typeof RegisterInput>;

export const LoginInput = z.object({
  email: z.email(),
  password: z.string().min(1).max(128),
});
export type LoginInput = z.infer<typeof LoginInput>;

/** PATCH /api/users/me */
export const UpdateProfileInput = z
  .object({
    displayName: z.string().trim().min(2).max(60).optional(),
    currentPassword: z.string().max(128).optional(),
    newPassword: Password.optional(),
  })
  .refine((v) => !v.newPassword || v.currentPassword, {
    message: "currentPassword is required to set a new password",
    path: ["currentPassword"],
  });
export type UpdateProfileInput = z.infer<typeof UpdateProfileInput>;

/** PATCH /api/users/:id (admin) */
export const AdminUpdateUserInput = z.object({
  role: UserRole.optional(),
  active: z.boolean().optional(),
  displayName: z.string().trim().min(2).max(60).optional(),
});
export type AdminUpdateUserInput = z.infer<typeof AdminUpdateUserInput>;

/** GET /api/users (admin) */
export const UserListQuery = z.object({
  q: z.string().max(80).optional(),
  role: UserRole.optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});
export type UserListQuery = z.infer<typeof UserListQuery>;

/** Response of POST /api/auth/login and /api/auth/register */
export const AuthResponse = z.object({
  token: z.string(),
  expiresAt: z.iso.datetime(),
  user: PublicUser,
});
export type AuthResponse = z.infer<typeof AuthResponse>;

/** JWT payload */
export const JwtClaims = z.object({
  sub: z.string(),
  role: UserRole,
  email: z.email(),
});
export type JwtClaims = z.infer<typeof JwtClaims>;
