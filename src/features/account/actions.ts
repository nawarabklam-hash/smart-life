"use server";

import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { isApiError } from "@/lib/api/errors";
import { getClientIp } from "@/lib/api/client-ip";
import { apiFetch } from "@/lib/api/server";
import type { components } from "@/lib/api/schema";
import { redirect } from "@/i18n/navigation";
import { routing, type AppLocale } from "@/i18n/routing";
import { links, safeNext } from "@/lib/links";
import { forgotSchema, loginSchema, resetRequestSchema } from "./schemas";
import { endSession, getStoreToken, startSession } from "./session";

type AuthResponse = components["schemas"]["AuthResponse"];

export type AuthState = {
  ok?: boolean;
  /** The server's translated message, shown as is (CLAUDE.md, Errors). */
  message?: string;
  fieldErrors?: Record<string, string[]>;
};

/** Server actions cannot read the root params: the form sends its language, checked here. */
function localeOf(value: string): AppLocale {
  return hasLocale(routing.locales, value) ? value : routing.defaultLocale;
}

async function failure(error: unknown, locale: AppLocale): Promise<AuthState> {
  if (isApiError(error) && error.code) return { message: error.message, fieldErrors: error.fieldErrors };
  const t = await getTranslations({ locale, namespace: "Auth" });
  return {
    message: isApiError(error) && error.status === 429 ? t("errors.throttled") : t("errors.generic"),
  };
}

/**
 * Store sign-in (our BFF, TD §1.1): the browser sends email and password here, we call
 * POST /auth/login and keep the token in an httpOnly cookie. Then back to the page the customer came
 * from. Admin accounts cannot sign in here (the API answers "wrong details").
 */
export async function login(input: { email: string; password: string }, localeValue: string, next: string): Promise<AuthState> {
  const locale = localeOf(localeValue);
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) return failure(null, locale);

  try {
    const response = await apiFetch<AuthResponse>({
      path: "/auth/login",
      method: "POST",
      locale,
      body: parsed.data,
      clientIp: await getClientIp(),
      handleNotFound: true,
    });
    await startSession(response.data.token, response.data.user);
  } catch (error) {
    return failure(error, locale);
  }
  return redirect({ href: safeNext(next), locale });
}

/**
 * Sign-up, customer or trader (POST /auth/register, multipart for the optional commercial register
 * photo). The API returns a token at once (no email confirmation), so the new account is signed in.
 * A trader starts `pending` and sees retail prices until approved.
 */
export async function register(data: FormData, localeValue: string, next: string): Promise<AuthState> {
  const locale = localeOf(localeValue);
  try {
    const response = await apiFetch<AuthResponse>({
      path: "/auth/register",
      method: "POST",
      locale,
      body: data,
      clientIp: await getClientIp(),
      handleNotFound: true,
    });
    await startSession(response.data.token, response.data.user);
  } catch (error) {
    return failure(error, locale);
  }
  return redirect({ href: safeNext(next), locale });
}

/** Sign out: revoke the token on the server (best effort), clear the cookies, back to the home page. */
export async function logout(localeValue: string): Promise<void> {
  const locale = localeOf(localeValue);
  const token = await getStoreToken();
  if (token) {
    try {
      await apiFetch({
        path: "/auth/logout",
        method: "POST",
        locale,
        token,
        handleNotFound: true,
      });
    } catch {
      // Already revoked or the API is down: the cookies are cleared anyway.
    }
  }
  await endSession();
  redirect({ href: links.home(), locale });
}

/** "Forgot password": the server answers the same whether the email has an account or not. */
export async function forgotPassword(input: { email: string }, localeValue: string): Promise<AuthState> {
  const locale = localeOf(localeValue);
  const parsed = forgotSchema.safeParse(input);
  if (!parsed.success) return failure(null, locale);
  try {
    await apiFetch({
      path: "/auth/forgot-password",
      method: "POST",
      locale,
      body: parsed.data,
      clientIp: await getClientIp(),
      handleNotFound: true,
    });
    return { ok: true };
  } catch (error) {
    return failure(error, locale);
  }
}

/** A new password from the emailed link (/auth/reset?token=…&email=…). No sign-in follows. */
export async function resetPassword(input: { token: string; email: string; password: string }, localeValue: string): Promise<AuthState> {
  const locale = localeOf(localeValue);
  const parsed = resetRequestSchema.safeParse(input);
  if (!parsed.success) return failure(null, locale);
  try {
    await apiFetch({
      path: "/auth/reset-password",
      method: "POST",
      locale,
      body: parsed.data,
      clientIp: await getClientIp(),
      handleNotFound: true,
    });
    return { ok: true };
  } catch (error) {
    return failure(error, locale);
  }
}
