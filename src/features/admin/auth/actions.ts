"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { isApiError } from "@/lib/api/errors";
import { apiFetch } from "@/lib/api/server";
import { isProduction } from "@/lib/env";
import type { components } from "@/lib/api/schema";
import { adminLocale, adminT } from "../i18n";
import { loginSchema } from "./schemas";
import { ADMIN_COOKIE, ADMIN_COOKIE_MAX_AGE, getAdminToken } from "./session";

type AdminAuthResponse = components["schemas"]["AdminAuthResponse"];

export type LoginState = {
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
  redirect("/admin");
}

/** Sign out: revoke the token on the server (best effort), clear the cookie, back to login. */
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
  redirect("/admin/login");
}
