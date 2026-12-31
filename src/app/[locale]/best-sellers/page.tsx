import type { Metadata } from "next";
import { locale as rootLocale } from "next/root-params";
import { getTranslations } from "next-intl/server";
import { SelectionScreen } from "@/features/listing/screens/SelectionScreen";
import type { AppLocale } from "@/i18n/routing";
import { links } from "@/lib/links";
import { activeFilterCount, CATEGORY_SORTS, parseListing, toSearchParams } from "@/lib/listing";
import { listingSeo } from "@/lib/seo";

export async function generateMetadata({ searchParams }: PageProps<"/[locale]/best-sellers">): Promise<Metadata> {
  const [locale, query, t] = await Promise.all([rootLocale(), searchParams, getTranslations("Listing")]);
  const state = parseListing(toSearchParams(query), CATEGORY_SORTS);
  return {
    title: t("bestSellers"),
    description: t("bestSellersDescription"),
    ...listingSeo(locale as AppLocale, links.bestSellers(), state.page, activeFilterCount(state) > 0 || state.sort !== null),
  };
}

/**
 * /best-sellers (owner, 2026-12-30): the products sold most in the last 90 days, ranked by the server.
 * Read with CATEGORY_SORTS: "best_selling" is our name for the default, never a value the API knows.
 */
export default async function BestSellersRoute({ searchParams }: PageProps<"/[locale]/best-sellers">) {
  const [locale, query] = await Promise.all([rootLocale(), searchParams]);
  return <SelectionScreen only="best_sellers" locale={locale as AppLocale} state={parseListing(toSearchParams(query), CATEGORY_SORTS)} />;
}
