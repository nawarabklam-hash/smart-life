import { z } from "zod";

/**
 * Login form shape (openapi: LoginRequest). The error texts here are keys into
 * messages/admin/ar.json ("Login" namespace), translated by the form.
 */
export const loginSchema = z.object({
  email: z.string().trim().min(1, "emailRequired").pipe(z.email("emailInvalid")),
  password: z.string().min(1, "passwordRequired"),
});

export type LoginInput = z.infer<typeof loginSchema>;

/** Forgot password (openapi: /admin/auth/forgot-password). Error keys are under "Password.error". */
export const forgotSchema = z.object({
  email: z.string().trim().min(1, "emailRequired").pipe(z.email("emailInvalid")),
});
export type ForgotInput = z.infer<typeof forgotSchema>;

/** A new password from a reset link or a staff invite (ResetPasswordRequest: at least 8 characters). */
export const resetSchema = z
  .object({ password: z.string().min(8, "passwordMin"), confirm: z.string() })
  .refine((value) => value.password === value.confirm, { path: ["confirm"], message: "mismatch" });
export type ResetInput = z.infer<typeof resetSchema>;

/** Change one's own password while signed in (PUT /admin/me/password: the current one, then at least 8). */
export const changePasswordSchema = z
  .object({ current_password: z.string().min(1, "currentRequired"), password: z.string().min(8, "passwordMin"), confirm: z.string() })
  .refine((value) => value.password === value.confirm, { path: ["confirm"], message: "mismatch" });
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
