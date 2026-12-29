/**
 * Google Analytics 4 on the store (owner's decision, 2026-12-29): how many visitors, from where, and
 * which pages. The store's owner reads it in Google's own app; nothing of it is in our admin panel.
 * The ID is public (every visitor's browser gets it). Only this address counts: never staging or local.
 */
export const analytics = { id: "G-N5S46BKRJS", host: "smartlife.sy" } as const;

export function countsVisitors(siteUrl: string): boolean {
  return new URL(siteUrl).hostname === analytics.host;
}

/** Pages with something personal in their address or title (order numbers, reset tokens, search words). */
const personal = /^\/(?:ar|en)\/(?:account|auth|checkout|search)(?=\/|$)/;

/** What says where a visitor came from (a Facebook post, an ad). Every other parameter stays with us. */
const sourceParam = /^(?:utm_[a-z_]+|gclid|fbclid)$/;

/** A page as Google may see it: `/ar/account/orders/SL-1` is only `/ar/account`, and a token never leaves. */
export function pageForAnalytics(address: string, title: string): { page_location: string; page_title: string } {
  const url = new URL(address);
  const section = personal.exec(url.pathname)?.[0];
  const page = new URL(section ?? url.pathname, url.origin);
  for (const [name, value] of url.searchParams) if (sourceParam.test(name)) page.searchParams.append(name, value);
  return { page_location: page.href, page_title: section ?? title };
}
