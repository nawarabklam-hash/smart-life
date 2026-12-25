import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { forbidden, redirect } from "next/navigation";
import { after } from "next/server";
import { isApiError } from "@/lib/api/errors";
import { apiFetch, apiGet } from "@/lib/api/server";
import type { components } from "@/lib/api/schema";
import { adminLocale } from "../i18n";

export type AdminUser = components["schemas"]["AdminUser"];
export type Ability = components["schemas"]["Ability"];

/**
 * Admin session (CLAUDE.md, Admin panel).
 * The admin's Sanctum token lives in its own httpOnly cookie, never shared with the store and never
 * readable by browser JavaScript. Per request only: never call these inside "use cache".
 */
export const ADMIN_COOKIE = "sl_admin";

/** The token has no expiry on the server; the cookie ends after 7 days and the admin signs in again. */
export const ADMIN_COOKIE_MAX_AGE = 60 * 60 * 24 * 7;

export async function getAdminToken(): Promise<string | null> {
  return (await cookies()).get(ADMIN_COOKIE)?.value ?? null;
}

/**
 * The signed-in admin from GET /admin/me, or null (no cookie, or a revoked / invalid token).
 * Wrapped in React `cache` so one request calls /admin/me once, however many components ask.
 */
export const getAdminUser = cache(async (): Promise<AdminUser | null> => {
  const token = await getAdminToken();
  if (!token) return null;

  try {
    const response = await apiGet<{ data: AdminUser }>({ path: "/admin/me", locale: adminLocale, token });
    return response.data;
  } catch (error) {
    if (isApiError(error) && (error.status === 401 || error.status === 403)) return null;
    throw error;
  }
});

/** For every protected admin screen: the admin, or a redirect to the login page. */
export async function requireAdmin(): Promise<AdminUser> {
  const user = await getAdminUser();
  if (!user) redirect("/admin/login");
  return user;
}

/**
 * For a section that needs an ability: the admin, or the "owner only" page (403 when not streamed yet).
 * A refusal is written to the audit log (REQ14 1), after the page is sent: the page is drawn from the session's abilities,
 * so the API would not see it otherwise.
 */
export async function requireAbility(ability: Ability): Promise<AdminUser> {
  const user = await requireAdmin();
  if (!user.abilities.includes(ability)) {
    const token = await getAdminToken(); // read here: `after` cannot read cookies
    if (token) after(() => reportAccessDenied(token, ability));
    forbidden(); // the "owner only" page (forbidden.tsx), never a silent redirect
  }
  return user;
}

/**
 * requireAbility with the page's own data asked for at the same time, not after it: one wait instead
 * of two. Nothing is shown before the check passes, and the API checks the token again for each
 * call. An error in `data` counts only when the page awaits it, so an ended session still goes to login.
 */
export async function requireAbilityWith<T>(ability: Ability, load: (token: string) => Promise<T>): Promise<{ user: AdminUser; token: string; data: Promise<T> }> {
  const token = await getAdminToken();
  if (!token) redirect("/admin/login");
  const data = load(token);
  data.catch(() => undefined);
  return { user: await requireAbility(ability), token, data };
}

/**
 * POST /admin/audit-logs/access-denied (REQ14 1). The server writes one row per account and ability
 * every 10 minutes, so no check here. Best effort: a failure never stops the "owner only" page.
 */
async function reportAccessDenied(token: string, ability: Ability): Promise<void> {
  try {
    await apiFetch({ path: "/admin/audit-logs/access-denied", method: "POST", locale: adminLocale, token, body: { ability }, handleNotFound: true });
  } catch {
    // Logged or not, the page still says "owner only".
  }
}
