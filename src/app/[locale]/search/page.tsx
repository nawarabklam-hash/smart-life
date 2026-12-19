import type { Metadata } from "next";
import { locale as rootLocale } from "next/root-params";
import { getTranslations } from "next-intl/server";
import { SearchScreen, searchTextOf } from "@/features/search/screens/SearchScreen";
import type { AppLocale } from "@/i18n/routing";

/** /{locale}/search?q=: search results (TD §8.1). Never indexed (SRS §7.3); crawlers may follow its links. */
export async function generateMetadata({ searchParams }: PageProps<"/[locale]/search">): Promise<Metadata> {
  const [t, query] = await Promise.all([getTranslations("Listing"), searchParams]);
  const q = searchTextOf(query);
  return { title: q ? t("searchResults", { q }) : t("searchTitle"), robots: { index: false, follow: true } };
}

export default async function SearchRoute({ searchParams }: PageProps<"/[locale]/search">) {
  return <SearchScreen locale={(await rootLocale()) as AppLocale} searchParams={await searchParams} />;
}
