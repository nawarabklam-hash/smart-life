import type { Metadata } from "next";
import { locale as rootLocale } from "next/root-params";
import { getTranslations } from "next-intl/server";
import { AllProductsScreen } from "@/features/listing/screens/AllProductsScreen";
import type { AppLocale } from "@/i18n/routing";
import { links } from "@/lib/links";
import { activeFilterCount, CATEGORY_SORTS, parseListing, toSearchParams } from "@/lib/listing";
import { listingSeo } from "@/lib/seo";

export async function generateMetadata({ searchParams }: PageProps<"/[locale]/products">): Promise<Metadata> {
  const [locale, query, t] = await Promise.all([rootLocale(), searchParams, getTranslations("Listing")]);
  const state = parseListing(toSearchParams(query), CATEGORY_SORTS);
  return {
    title: t("allProducts"),
    ...listingSeo(locale as AppLocale, links.products(), state.page, activeFilterCount(state) > 0 || state.sort !== null),
  };
}

export default async function AllProductsRoute({ searchParams }: PageProps<"/[locale]/products">) {
  const [locale, query] = await Promise.all([rootLocale(), searchParams]);
  return <AllProductsScreen locale={locale as AppLocale} state={parseListing(toSearchParams(query), CATEGORY_SORTS)} />;
}
