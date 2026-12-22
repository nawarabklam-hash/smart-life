import type { Metadata } from "next";
import { locale as rootLocale } from "next/root-params";
import { getTranslations } from "next-intl/server";
import { CategoriesScreen } from "@/features/categories/screens/CategoriesScreen";
import type { AppLocale } from "@/i18n/routing";
import { links } from "@/lib/links";
import { storeAlternates } from "@/lib/seo";

/**
 * /{locale}/categories (owner's categories spec): indexed, "Categories | Smart Life". The canonical
 * never carries the phone's `?c=` selection, so there is one page for search engines.
 */
export async function generateMetadata(): Promise<Metadata> {
  const locale = (await rootLocale()) as AppLocale;
  const t = await getTranslations("Categories");
  return { title: t("title"), description: t("description"), alternates: storeAlternates(locale, links.categories()) };
}

export default async function CategoriesPage() {
  return <CategoriesScreen locale={(await rootLocale()) as AppLocale} />;
}
