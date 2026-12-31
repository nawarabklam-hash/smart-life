import type { Metadata } from "next";
import { locale as rootLocale } from "next/root-params";
import { getTranslations } from "next-intl/server";
import { SelectionScreen } from "@/features/listing/screens/SelectionScreen";
import type { AppLocale } from "@/i18n/routing";
import { links } from "@/lib/links";
import { activeFilterCount, CATEGORY_SORTS, parseListing, toSearchParams } from "@/lib/listing";
import { listingSeo } from "@/lib/seo";

export async function generateMetadata({ searchParams }: PageProps<"/[locale]/offers">): Promise<Metadata> {
  const [locale, query, t] = await Promise.all([rootLocale(), searchParams, getTranslations("Listing")]);
  const state = parseListing(toSearchParams(query), CATEGORY_SORTS);
  return {
    title: t("offers"),
    description: t("offersDescription"),
    ...listingSeo(locale as AppLocale, links.offers(), state.page, activeFilterCount(state) > 0 || state.sort !== null),
  };
}

/** /offers (owner, 2026-12-30): every product marked as an offer in the panel. */
export default async function OffersRoute({ searchParams }: PageProps<"/[locale]/offers">) {
  const [locale, query] = await Promise.all([rootLocale(), searchParams]);
  return <SelectionScreen only="offers" locale={locale as AppLocale} state={parseListing(toSearchParams(query), CATEGORY_SORTS)} />;
}
