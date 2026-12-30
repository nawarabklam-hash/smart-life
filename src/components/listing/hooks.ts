"use client";

import { keepPreviousData, useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { useLocale } from "next-intl";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { clientGet } from "@/lib/api/client";
import type { Facets, ListResponse, ProductCard } from "@/lib/api/types";
import { apiQuery, type Filters, type ListingState } from "@/lib/listing";

/*
 * Client-side list calls, always through our BFF (/api/proxy adds the token of a signed-in
 * customer, so an approved trader keeps wholesale prices). Used by the "Show more" button and by
 * the phone filter panel's live count.
 */

type ProductList = ListResponse<ProductCard>;

/** Where a list comes from: the API paths, and the search text for the search page. */
/** `noBrands`: a brand's own page, where a brand filter makes no sense (its facets' brands are dropped). `only`: a selection of the catalog, by the API's own flag. */
export type ListingSource = { products: string; facets: string; q?: string; noBrands?: boolean; only?: ListingSelection };
export type ListingSelection = "offers" | "best_sellers";

/** The filter panel waits this long after the last change before asking (the search API allows 60 a minute). */
const PREVIEW_DELAY_MS = 400;

/**
 * The pages shown so far: the server's page first, then each page "Show more" brings. Keyed by the
 * list without its page, and dropped when the list leaves the screen, so a new visit starts again
 * from the server's page.
 */
export function useProductPages({
  source,
  state,
  initial,
}: {
  source: ListingSource;
  state: ListingState;
  initial: ProductList;
}) {
  const locale = useLocale() as "ar" | "en";
  const query = { ...apiQuery({ ...state, page: 1 }), q: source.q, ...(source.only && { [source.only]: true }) };
  return useInfiniteQuery({
    queryKey: ["listing", "pages", locale, source.products, query, initial.meta.page],
    queryFn: ({ pageParam }) => clientGet<ProductList>({ bff: "/api/proxy", path: source.products, query: { ...query, page: pageParam }, locale }),
    initialPageParam: initial.meta.page,
    initialData: { pages: [initial], pageParams: [initial.meta.page] },
    getNextPageParam: (last) => (last.meta.page * last.meta.per_page < last.meta.total ? last.meta.page + 1 : undefined),
    staleTime: Infinity,
    gcTime: 0,
    retry: false,
  });
}

/**
 * What the phone filter panel's choices would give, before they are applied: the number of
 * products (one product asked for, only `meta.total` is read) and the facets' counts. Asks once
 * the choices have rested for 400 ms; the last answer stays on screen meanwhile.
 */
export function useFilterPreview({
  source,
  filters,
  category,
  enabled,
}: {
  source: ListingSource;
  filters: Filters;
  category?: string;
  enabled: boolean;
}) {
  const locale = useLocale() as "ar" | "en";
  const settled = useDebouncedValue(filters, PREVIEW_DELAY_MS);
  const query = { ...apiQuery({ ...settled, category }, 1), q: source.q, ...(source.only && { [source.only]: true }) };
  // The facets take the filters only (no per_page); an undefined value is left out of the address.
  const facetsQuery = { ...query, per_page: undefined };
  return useQuery({
    queryKey: ["listing", "preview", locale, source.products, query],
    queryFn: async () => {
      const [list, facets] = await Promise.all([
        clientGet<ProductList>({ bff: "/api/proxy", path: source.products, query, locale }),
        clientGet<{ data: Facets }>({ bff: "/api/proxy", path: source.facets, query: facetsQuery, locale }),
      ]);
      return { total: list.meta.total, facets: source.noBrands ? { ...facets.data, brands: [] } : facets.data };
    },
    enabled,
    placeholderData: keepPreviousData,
    staleTime: 60_000,
    retry: false,
  });
}
