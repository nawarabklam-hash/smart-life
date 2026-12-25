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

/** What the reset action accepts: only the contract's fields (ResetPasswordRequest). The email comes from the link. */
export const resetRequestSchema = z.object({ token: z.string().min(1), email: z.string().min(1), password: z.string().min(8) });

/**
 * Change one's own password while signed in (PUT /admin/me/password). The contract asks for 8
 * characters; a digit and "not the current one" are the owner's rules, checked here too (BACKEND_REQUESTS).
 */
export const changePasswordSchema = z
  .object({
    current_password: z.string().min(1, "currentRequired"),
    password: z.string().min(8, "passwordMin").regex(/\d/, "needDigit"),
    confirm: z.string().min(1, "confirmRequired"),
  })
  .superRefine((value, context) => {
    if (value.password !== "" && value.password === value.current_password) context.addIssue({ code: "custom", path: ["password"], message: "sameAsCurrent" });
    if (value.confirm !== "" && value.password !== value.confirm) context.addIssue({ code: "custom", path: ["confirm"], message: "mismatch" });
  });
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;

/** The live checklist under the new password (owner's design). `different` is unknown until a current one is typed. */
export function passwordChecks(password: string, current: string) {
  return {
    length: password.length >= 8,
    digit: /\d/.test(password),
    upperSymbol: /\p{Lu}/u.test(password) && /[^\p{L}\p{N}\s]/u.test(password),
    different: current !== "" && password !== current,
  };
}

/**
 * The strength bar (owner's design): one of 4 parts for each of 8+ characters, a digit, a capital and
 * a symbol. Weak until the required two pass, strong with all four.
 */
export function passwordStrength(password: string): { score: number; level: "weak" | "medium" | "strong" } {
  const parts = [password.length >= 8, /\d/.test(password), /\p{Lu}/u.test(password), /[^\p{L}\p{N}\s]/u.test(password)];
  const score = Math.max(1, parts.filter(Boolean).length);
  const level = !parts[0] || !parts[1] ? "weak" : score === 4 ? "strong" : "medium";
  return { score, level };
}
