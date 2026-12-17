"use server";

import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { refresh } from "next/cache";
import { isApiError } from "@/lib/api/errors";
import { apiFetch } from "@/lib/api/server";
import { redirect } from "@/i18n/navigation";
import { routing, type AppLocale } from "@/i18n/routing";
import { links } from "@/lib/links";
import type { AuthState } from "./actions";
import { emailSchema, passwordSchema, profileSchema, type EmailInput, type PasswordInput, type ProfileInput } from "./schemas";
import { getStoreToken } from "./session";

/**
 * "My account" changes (contract Account tag), all with the store token from the httpOnly cookie.
 * After a change the page re-renders on the server (`refresh`), so the header shows the new name
 * and the trader page its new status. A 401 (signed out elsewhere) goes to sign-in.
 */

function localeOf(value: string): AppLocale {
  return hasLocale(routing.locales, value) ? value : routing.defaultLocale;
}

type Call = { path: string; method: "PATCH" | "PUT" | "POST"; body: unknown; back: string };

async function send(call: Call, localeValue: string): Promise<AuthState> {
  const locale = localeOf(localeValue);
  const token = await getStoreToken();
  if (!token) return redirect({ href: links.login(call.back), locale });
  try {
    await apiFetch({ path: call.path, method: call.method, locale, token, body: call.body, handleNotFound: true });
  } catch (error) {
    if (isApiError(error) && error.status === 401) return redirect({ href: links.login(call.back), locale });
    if (isApiError(error) && error.code) return { message: error.message, fieldErrors: error.fieldErrors };
    const t = await getTranslations({ locale, namespace: "Auth" });
    return { message: isApiError(error) && error.status === 429 ? t("errors.throttled") : t("errors.generic") };
  }
  refresh();
  return { ok: true };
}

/** PATCH /me: name, phone (empty clears it) and the language of the emails. */
export async function updateProfile(input: ProfileInput, locale: string): Promise<AuthState> {
  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) return { message: undefined };
  const { name, phone, locale: emailLocale } = parsed.data;
  return send({ path: "/me", method: "PATCH", body: { name, phone: phone || null, locale: emailLocale }, back: links.accountProfile() }, locale);
}

/** PUT /me/email with the current password. */
export async function changeEmail(input: EmailInput, locale: string): Promise<AuthState> {
  const parsed = emailSchema.safeParse(input);
  if (!parsed.success) return { message: undefined };
  return send({ path: "/me/email", method: "PUT", body: parsed.data, back: links.accountProfile() }, locale);
}

/** PUT /me/password: the server signs out the account's other sessions and keeps this one. */
export async function changePassword(input: PasswordInput, locale: string): Promise<AuthState> {
  const parsed = passwordSchema.safeParse(input);
  if (!parsed.success) return { message: undefined };
  const { current_password, password } = parsed.data;
  return send({ path: "/me/password", method: "PUT", body: { current_password, password }, back: links.accountProfile() }, locale);
}

/**
 * POST /me/trader-application (multipart: the optional commercial register photo). Allowed for a
 * customer with no trader profile, or a rejected trader; anything else is 409 STATE_CONFLICT,
 * whose message is shown as is. The customer keeps buying at retail while it waits.
 */
export async function applyAsTrader(data: FormData, locale: string): Promise<AuthState> {
  return send({ path: "/me/trader-application", method: "POST", body: data, back: links.accountTrader() }, locale);
}
