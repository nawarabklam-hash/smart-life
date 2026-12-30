import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import type { AppLocale } from "@/i18n/routing";
import { storeAlternates } from "@/lib/seo";

type AuthPage = "login" | "register" | "forgot" | "reset";

/** Sign-in pages are never indexed (only the catalog is, SRS §7.3); links on them are still followed. */
export async function authMetadata(page: AuthPage, locale: AppLocale): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: "Auth.meta" });
  return {
    title: t(page),
    robots: { index: false, follow: true },
    alternates: storeAlternates(locale, `/auth/${page}`),
  };
}

/** "My account" pages are private: never indexed, nothing to follow. */
export async function accountMetadata(page: "home" | "profile" | "trader" | "productRequest", locale: AppLocale): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: "Account.meta" });
  return { title: t(page), robots: { index: false, follow: false } };
}
