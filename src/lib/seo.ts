import type { Metadata } from "next";
import { routing, type AppLocale } from "@/i18n/routing";

/**
 * Canonical URL and language alternates for a store page (SRS §7.3). `path` has no language
 * prefix ("/pages/about"). URLs are relative: `metadataBase` in the store layout makes them absolute.
 */
export function storeAlternates(locale: AppLocale, path: string): Metadata["alternates"] {
  const suffix = path === "/" ? "" : path;
  return {
    canonical: `/${locale}${suffix}`,
    languages: {
      ...Object.fromEntries(routing.locales.map((other) => [other, `/${other}${suffix}`])),
      "x-default": `/${routing.defaultLocale}${suffix}`,
    },
  };
}
