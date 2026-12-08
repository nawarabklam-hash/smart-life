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
