/**
 * Store route builders (TD §8.1, owner's store-shell spec). Paths have no language prefix: the
 * next-intl Link from `@/i18n/navigation` adds /ar or /en.
 */
export const links = {
  home: () => "/",
  products: () => "/products",
  /** Every product marked as an offer in the panel (owner, 2026-12-30). */
  offers: () => "/offers",
  /** The products sold most in the last 90 days (owner, 2026-12-30). */
  bestSellers: () => "/best-sellers",
  categories: () => "/categories",
  category: (slug: string) => `/c/${encodeURIComponent(slug)}`,
  brand: (slug: string) => `/b/${encodeURIComponent(slug)}`,
  /** `variant`: open on that combination (a barcode match, a shared link). Canonical URLs leave it out. */
  product: (slug: string, variant?: number) => `/p/${encodeURIComponent(slug)}${variant ? `?variant=${variant}` : ""}`,
  search: () => "/search",
  cart: () => "/cart",
  checkout: () => "/checkout",
  /** TD §8.1: where a placed order lands. */
  checkoutSuccess: (number: string) => `/checkout/success/${encodeURIComponent(number)}`,
  page: (key: string) => `/pages/${key}`,
  login: (next?: string) => withNext("/auth/login", next),
  register: (next?: string) => withNext("/auth/register", next),
  forgotPassword: (next?: string) => withNext("/auth/forgot", next),
  account: () => "/account",
  /** `back`: the page "Back" returns to (owner: wherever the customer opened it from). */
  accountProfile: (back?: string) => withBack("/account/profile", back),
  accountTrader: (back?: string) => withBack("/account/trader", back),
  accountOrders: () => "/account/orders",
  /** `q`: what the customer searched for, to start the form with. */
  accountProductRequest: (q?: string) => `/account/product-request${q ? `?q=${encodeURIComponent(q)}` : ""}`,
  accountOrder: (number: string) => `/account/orders/${encodeURIComponent(number)}`,
} as const;

/**
 * Where to go back after signing in (owner, 2026-12-17: the page the customer came from). Only a
 * path inside the store, without the language prefix: anything else ("//evil.com", "https://...",
 * "/\\evil.com") falls back to the home page, so the link cannot send anyone to another site.
 */
export function safeNext(next: string | string[] | null | undefined): string {
  if (typeof next !== "string" || !next.startsWith("/") || next.startsWith("//") || next.includes("\\")) return links.home();
  // The auth pages themselves are never a destination.
  if (next.startsWith("/auth/")) return links.home();
  return next;
}

function withBack(path: string, back: string | undefined): string {
  const target = safeNext(back);
  return target === links.home() ? path : `${path}?back=${encodeURIComponent(target)}`;
}

function withNext(path: string, next: string | undefined): string {
  const back = safeNext(next);
  return back === links.home() ? path : `${path}?next=${encodeURIComponent(back)}`;
}

/** Calls a number from the settings ("+963 11 000 0000" -> tel:+963110000000). */
export function phoneLink(phone: string | null | undefined): string | null {
  const number = phone?.replace(/[^\d+]/g, "") ?? "";
  return /\d/.test(number) ? `tel:${number}` : null;
}

/** A WhatsApp chat with a number from the settings ("+963 900 000 000" -> https://wa.me/963900000000). */
export function whatsappLink(phone: string | null | undefined): string | null {
  const digits = phone?.replace(/\D/g, "") ?? "";
  return digits ? `https://wa.me/${digits}` : null;
}

/**
 * A full address as a store path without its language ("https://smartlife.sy/ar/offers" -> "/offers"),
 * or null when it is another site, or the panel.
 */
export function storePath(url: string, siteUrl: string): string | null {
  if (!URL.canParse(url)) return null;
  const { hostname, port, pathname, search } = new URL(url);
  const site = new URL(siteUrl);
  if (hostname.replace(/^www\./, "") !== site.hostname.replace(/^www\./, "") || port !== site.port) return null;
  const path = pathname.replace(/^\/(ar|en)(?=\/|$)/, "") || links.home();
  return /^\/(admin|api)(\/|$)/.test(path) || path.startsWith("//") ? null : `${path}${search}`;
}
