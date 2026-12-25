"use server";

import { cookies } from "next/headers";
import { isApiError } from "@/lib/api/errors";
import { getClientIp } from "@/lib/api/client-ip";
import { apiFetch } from "@/lib/api/server";
import { isProduction } from "@/lib/env";
import type { components } from "@/lib/api/schema";
import { adminLocale, adminT } from "../i18n";
import { changePasswordSchema, forgotSchema, loginSchema, resetRequestSchema } from "./schemas";
import { ADMIN_COOKIE, ADMIN_COOKIE_MAX_AGE, getAdminToken } from "./session";

type AdminAuthResponse = components["schemas"]["AdminAuthResponse"];

export type LoginState = {
  /** Signed in: the form then opens the panel with a full load (lib/open-fresh). */
  ok?: true;
  /** The server's translated message, shown as is (CLAUDE.md, Errors). */
  message?: string;
  fieldErrors?: Record<string, string[]>;
};

/**
 * Admin sign-in. Runs on our server (our BFF): the browser sends email and password here, we call
 * POST /admin/auth/login and keep the token in an httpOnly cookie. The token never reaches the browser.
 */
export async function adminLogin(input: { email: string; password: string }): Promise<LoginState> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) return { message: adminT("Login")("genericError") };

  let token: string;
  try {
    const response = await apiFetch<AdminAuthResponse>({
      path: "/admin/auth/login",
      method: "POST",
      locale: adminLocale,
      body: parsed.data,
      clientIp: await getClientIp(),
      handleNotFound: true,
    });
    token = response.data.token;
  } catch (error) {
    if (isApiError(error) && error.code) {
      return { message: error.message, fieldErrors: error.fieldErrors };
    }
    return { message: adminT("Login")("genericError") };
  }

  (await cookies()).set(ADMIN_COOKIE, token, {
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax",
    path: "/",
    maxAge: ADMIN_COOKIE_MAX_AGE,
  });
  return { ok: true };
}

/** Sign out: revoke the token on the server (best effort) and clear the cookie. The caller opens the login page. */
export async function adminLogout(): Promise<void> {
  const token = await getAdminToken();
  if (token) {
    try {
      await apiFetch({ path: "/admin/auth/logout", method: "POST", locale: adminLocale, token, handleNotFound: true });
    } catch {
      // Already revoked or the API is down: the cookie is cleared anyway.
    }
  }
  (await cookies()).delete(ADMIN_COOKIE);
}

/** `signedOut`: the session ended meanwhile, the form opens the login page. */
export type PasswordState = { ok: boolean; signedOut?: true; message?: string; fieldErrors?: Record<string, string[]>; revokedSessions?: number };

/**
 * "Forgot password": POST /admin/auth/forgot-password. The server answers the same whether the email
 * has an account or not, so the page always says "if it is an account, the link is on its way".
 */
export async function adminForgotPassword(input: { email: string }): Promise<PasswordState> {
  const parsed = forgotSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: adminT("Password")("error.generic") };
  try {
    await apiFetch({ path: "/admin/auth/forgot-password", method: "POST", locale: adminLocale, body: parsed.data, clientIp: await getClientIp(), handleNotFound: true });
    return { ok: true };
  } catch (error) {
    if (isApiError(error) && error.code) return { ok: false, message: error.message, fieldErrors: error.fieldErrors };
    return { ok: false, message: adminT("Password")("error.generic") };
  }
}

/**
 * A new password from the emailed link: a reset link or a staff invite (valid 48 hours), both through
 * POST /admin/auth/reset-password with the link's token and email. No sign-in follows: the admin then
 * signs in with the new password.
 */
export async function adminResetPassword(input: { token: string; email: string; password: string }): Promise<PasswordState> {
  const parsed = resetRequestSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: adminT("Password")("error.generic") };
  try {
    await apiFetch({ path: "/admin/auth/reset-password", method: "POST", locale: adminLocale, body: parsed.data, clientIp: await getClientIp(), handleNotFound: true });
    return { ok: true };
  } catch (error) {
    if (isApiError(error) && error.code) return { ok: false, message: error.message, fieldErrors: error.fieldErrors };
    return { ok: false, message: adminT("Password")("error.generic") };
  }
}

/**
 * The signed-in admin changes their own password: PUT /admin/me/password with the current one.
 * The server signs out the account's other sessions and keeps this one, so the cookie stays, and
 * says how many it signed out (REQ13 34).
 * A wrong current password comes back as VALIDATION_FAILED on `current_password`.
 */
export async function adminChangePassword(input: { current_password: string; password: string; confirm: string }): Promise<PasswordState> {
  const parsed = changePasswordSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: adminT("Password")("error.generic") };
  const token = await getAdminToken();
  if (!token) return { ok: false, signedOut: true };
  try {
    const response = await apiFetch<{ data: { revoked_sessions: number } }>({
      path: "/admin/me/password",
      method: "PUT",
      locale: adminLocale,
      token,
      body: { current_password: parsed.data.current_password, password: parsed.data.password },
      handleNotFound: true,
    });
    return { ok: true, revokedSessions: response.data.revoked_sessions };
  } catch (error) {
    if (isApiError(error) && error.status === 401) return { ok: false, signedOut: true };
    if (isApiError(error) && error.code) return { ok: false, message: error.message, fieldErrors: error.fieldErrors };
    return { ok: false, message: adminT("Password")("error.generic") };
  }
}
