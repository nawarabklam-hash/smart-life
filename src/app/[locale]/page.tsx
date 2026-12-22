import type { Metadata } from "next";
import { locale as rootLocale } from "next/root-params";
import { getTranslations } from "next-intl/server";
import { HomeScreen } from "@/features/home/screens/HomeScreen";
import type { AppLocale } from "@/i18n/routing";
import { links } from "@/lib/links";
import { storeAlternates } from "@/lib/seo";

/**
 * /{locale}: the home page (TD §8.1, owner's home spec). Its own full title (not the "%s | Smart
 * Life" template), a short description, the canonical and the /ar - /en alternates.
 */
export async function generateMetadata(): Promise<Metadata> {
  const locale = (await rootLocale()) as AppLocale;
  const t = await getTranslations("Home");
  return {
    title: { absolute: t("metaTitle") },
    description: t("metaDescription"),
    alternates: storeAlternates(locale, links.home()),
    openGraph: { type: "website", title: t("metaTitle"), description: t("metaDescription"), url: `/${locale}` },
  };
}

export default async function HomePage() {
  return <HomeScreen locale={(await rootLocale()) as AppLocale} />;
}
