/**
 * Store route builders (TD §8.1, owner's store-shell spec). Paths have no language prefix: the
 * next-intl Link from `@/i18n/navigation` adds /ar or /en.
 */
export const links = {
  home: () => "/",
  categories: () => "/categories",
  category: (slug: string) => `/c/${encodeURIComponent(slug)}`,
  search: () => "/search",
  page: (key: string) => `/pages/${key}`,
} as const;

/** A WhatsApp chat with a number from the settings ("+963 900 000 000" -> https://wa.me/963900000000). */
export function whatsappLink(phone: string | null | undefined): string | null {
  const digits = phone?.replace(/\D/g, "") ?? "";
  return digits ? `https://wa.me/${digits}` : null;
}
