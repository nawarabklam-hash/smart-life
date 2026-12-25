import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "@/i18n/navigation";
import { links } from "@/lib/links";
import { isApiError } from "@/lib/api/errors";
import { apiGet } from "@/lib/api/server";
import type { components } from "@/lib/api/schema";
import { isProduction } from "@/lib/env";
import type { AppLocale } from "@/i18n/routing";

export type StoreUser = components["schemas"]["StoreUser"];

/**
 * Store session (TD 09, CLAUDE.md Rendering and caching).
 * The customer's or trader's Sanctum token lives in its own httpOnly cookie, never shared with the
 * admin's `sl_admin` and never readable by browser JavaScript. Per request only: never call these
 * inside "use cache".
 */
export const STORE_COOKIE = "sl_store";

/**
 * Which price path the server uses (TD §1.1): "wholesale" only for an approved trader. It decides
 * the path, never the price: prices always come from the API with the token. Not secret.
 */
export const TIER_COOKIE = "sl_tier";

/** The store token has no expiry on the server; the cookie ends after 30 days (TD §1.1). */
const COOKIE_MAX_AGE = 60 * 60 * 24 * 30;

const cookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: "lax",
  path: "/",
  maxAge: COOKIE_MAX_AGE,
} as const;

export async function getStoreToken(): Promise<string | null> {
  return (await cookies()).get(STORE_COOKIE)?.value ?? null;
}

/**
 * The token to fetch catalog data with, only on the wholesale path (`sl_tier=wholesale` and a token).
 * Everyone else gets null and reads the cached retail data. Per request: never inside "use cache".
 */
export async function getWholesaleToken(): Promise<string | null> {
  const jar = await cookies();
  if (jar.get(TIER_COOKIE)?.value !== "wholesale") return null;
  return jar.get(STORE_COOKIE)?.value ?? null;
}

/** After a sign-in or a sign-up (server actions only): keep the token and the price path. */
export async function startSession(token: string, user: StoreUser): Promise<void> {
  const jar = await cookies();
  jar.set(STORE_COOKIE, token, cookieOptions);
  await setPriceTier(user);
}

/** The price path cookie, as the account is now (server actions only). */
export async function setPriceTier(user: StoreUser): Promise<void> {
  const jar = await cookies();
  if (user.pricing_tier === "wholesale") jar.set(TIER_COOKIE, "wholesale", cookieOptions);
  else jar.delete(TIER_COOKIE);
}

/** After a sign-out (server actions only). */
export async function endSession(): Promise<void> {
  const jar = await cookies();
  jar.delete(STORE_COOKIE);
  jar.delete(TIER_COOKIE);
}

/**
 * The signed-in customer or trader from GET /me, or null (no cookie, or a revoked / invalid token).
 * Wrapped in React `cache` so one request calls /me once, however many components ask.
 */
export const getStoreUser = cache(async (locale: AppLocale): Promise<StoreUser | null> => {
  const token = await getStoreToken();
  if (!token) return null;

  try {
    const response = await apiGet<{ data: StoreUser }>({
      path: "/me",
      locale,
      token,
      handleNotFound: true,
    });
    return response.data;
  } catch (error) {
    // 401: revoked or unknown token. 403: the account was blocked.
    if (isApiError(error) && (error.status === 401 || error.status === 403)) return null;
    throw error;
  }
});

/**
 * Do the cookies still say what the account is? `user` is getStoreUser's answer. They differ when a
 * trader was approved or suspended while signed in, or when the server ended the session.
 */
export async function isSessionOutdated(user: StoreUser | null): Promise<boolean> {
  const jar = await cookies();
  if (!jar.has(STORE_COOKIE)) return false;
  if (!user) return true;
  return (user.pricing_tier === "wholesale") !== (jar.get(TIER_COOKIE)?.value === "wholesale");
}

/**
 * For the sign-in pages: is someone signed in? A failed check (API down) counts as "no", so the
 * page still shows its form instead of an error screen.
 */
export async function isSignedIn(locale: AppLocale): Promise<boolean> {
  try {
    return (await getStoreUser(locale)) !== null;
  } catch {
    return false;
  }
}

/**
 * For every /account page: the signed-in account, or the sign-in page that comes back to `path`
 * afterwards. Checked on the server on every request (CLAUDE.md: hiding a link is no protection).
 */
export async function requireStoreUser(locale: AppLocale, path: string): Promise<StoreUser> {
  const user = await getStoreUser(locale);
  if (!user) return redirect({ href: links.login(path), locale });
  return user;
}

/**
 * requireStoreUser with the page's own data asked for at the same time, not after it: one wait
 * instead of two. An error in `data` counts only when the page awaits it, so an ended session still
 * goes to sign-in.
 */
export async function requireStoreUserWith<T>(
  locale: AppLocale,
  path: string,
  load: (token: string) => Promise<T>,
): Promise<{ user: StoreUser; data: Promise<T> }> {
  const token = await getStoreToken();
  if (!token) return redirect({ href: links.login(path), locale });
  const data = load(token);
  data.catch(() => undefined);
  return { user: await requireStoreUser(locale, path), data };
}

export type TraderProfile = components["schemas"]["TraderProfile"];

/** GET /me/trader: the account's trader profile, or null when it never applied. Per request, with the token. */
export async function getMyTraderProfile(locale: AppLocale): Promise<TraderProfile | null> {
  const token = await getStoreToken();
  if (!token) return null;
  const response = await apiGet<{ data: TraderProfile | null }>({ path: "/me/trader", locale, token, handleNotFound: true });
  return response.data;
}
