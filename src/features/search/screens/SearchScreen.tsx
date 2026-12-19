import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { ListingView } from "@/components/listing/ListingView";
import type { AppLocale } from "@/i18n/routing";
import { links } from "@/lib/links";
import { apiQuery, parseListing, SEARCH_SORTS, toSearchParams } from "@/lib/listing";
import { QUERY_MAX, QUERY_MIN, searchProducts } from "../services";

type SearchParams = Record<string, string | string[] | undefined>;

/** The search text from the address: trimmed, at most the contract's 100 characters. */
export function searchTextOf(searchParams: SearchParams): string {
  const value = searchParams.q;
  return (Array.isArray(value) ? value[0] : (value ?? "")).trim().slice(0, QUERY_MAX);
}

/**
 * /{locale}/search?q= (TD §8.1): the search results in the category page's design, with the same
 * filters and "Most relevant" as the default sort. The text needs 2 characters at least (contract),
 * checked here so the API is not asked for nothing. Too many searches a minute (429): "try again
 * shortly", no retry. Never indexed (metadata).
 */
export async function SearchScreen({ locale, searchParams }: { locale: AppLocale; searchParams: SearchParams }) {
  const t = await getTranslations("Listing");
  const q = searchTextOf(searchParams);
  if (q.length < QUERY_MIN) return <SearchMessage title={t("searchTitle")} text={t("searchTooShort", { min: QUERY_MIN })} />;

  const state = parseListing(toSearchParams(searchParams), SEARCH_SORTS);
  const result = await searchProducts(q, locale, apiQuery(state));
  if (result.status === "throttled") return <SearchMessage title={t("searchResults", { q })} text={t("throttled")} />;
  if (result.list.data.length === 0 && state.page > 1) notFound();

  return (
    <ListingView
      title={t("searchResults", { q })}
      empty={
        <div className="py-16 text-center">
          <p className="text-base font-semibold">{t("noResults", { q })}</p>
          <p className="mt-2 text-sm text-fg-muted">{t("noResultsHint")}</p>
        </div>
      }
      source={{ products: "/search", facets: "/search/facets", q }}
      basePath={links.search()}
      state={state}
      sorts={SEARCH_SORTS}
      facets={result.facets}
      list={result.list}
    />
  );
}

function SearchMessage({ title, text }: { title: string; text: string }) {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-10 lg:px-6">
      <h1 className="text-lg font-bold lg:text-2xl">{title}</h1>
      <p role="status" className="mt-4 text-base text-fg-muted">
        {text}
      </p>
    </div>
  );
}
