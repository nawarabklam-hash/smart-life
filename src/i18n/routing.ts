import { defineRouting } from "next-intl/routing";

/**
 * Store languages (TD 07, §8.2): Arabic is the default.
 * A URL without a language (e.g. "/") redirects to "/ar".
 */
export const routing = defineRouting({
  locales: ["ar", "en"],
  defaultLocale: "ar",
  localePrefix: "always",
  // TD §8.2: no language in the URL always goes to /ar, not to the browser's language.
  localeDetection: false,
});

export type AppLocale = (typeof routing.locales)[number];

/** Text direction per language. */
export function directionOf(locale: AppLocale): "rtl" | "ltr" {
  return locale === "ar" ? "rtl" : "ltr";
}
