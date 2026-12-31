import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { buttonStyles } from "@/components/ui/button-styles";
import { Link } from "@/i18n/navigation";
import type { Facets, ListResponse, ProductCard } from "@/lib/api/types";
import { formatCount } from "@/lib/format";
import {
  activeFilterCount,
  filtersOf,
  listingHref,
  listingSearch,
  NO_FILTERS,
  withFilters,
  type ListingState,
  type SortKey,
} from "@/lib/listing";
import { ActiveFilters } from "./ActiveFilters";
import { FilterSheet } from "./FilterSheet";
import { FilterBar } from "./FilterBar";
import type { ListingSource } from "./hooks";
import { ProductResults } from "./ProductResults";
import { SortControl } from "./SortControl";

/**
 * A product list page (owner's category spec), shared by the category and search pages:
 * - Phones: trail, title with the number of products, `above` (sub-category pills), a sticky bar
 *   with "Filter" and the sort, the filters that are on, two cards a row, "Show more".
 * - Desktop: the sort on the title's line, a sticky row of filter pills under the sub-categories
 *   (each opens a small panel), then the filters that are on, then the grid across the full width.
 * The two sticky bars are the page's own light blue, a little see-through.
 * A list with no product and no filter shows `empty` without any filter tools.
 */
export async function ListingView({
  title,
  logo,
  breadcrumb,
  above,
  empty,
  source,
  basePath,
  state,
  sorts,
  facets,
  list,
}: {
  title: ReactNode;
  /** Shown before the title, outside the heading (the brand page's logo). */
  logo?: ReactNode;
  breadcrumb?: ReactNode;
  above?: ReactNode;
  /** What an empty list without filters says (SRS §7.2). */
  empty: ReactNode;
  source: ListingSource;
  /** The route without the language ("/c/mobiles", "/search"). */
  basePath: string;
  state: ListingState;
  /** The page's sorts, the default first. */
  sorts: ReadonlyArray<SortKey>;
  facets: Facets;
  list: ListResponse<ProductCard>;
}) {
  const t = await getTranslations("Listing");
  const total = list.meta.total;
  const filtered = activeFilterCount(filtersOf(state)) > 0;
  const tools = total > 0 || filtered;

  const sortOptions = sorts.map((key, index) => ({
    key,
    label: t(`sorts.${key}`),
    // The default sort is left out of the address, so each list has one.
    href: listingHref(basePath, { ...state, sort: index === 0 ? null : key, page: 1 }, source.q),
    active: (state.sort ?? sorts[0]) === key,
  }));

  return (
    <div className="mx-auto w-full max-w-7xl px-4 pt-3 pb-10 lg:px-6">
      {breadcrumb}
      {/* Desktop spacing (owner's spec): trail 8px, title 12px, pills 12px, filters 20px, grid. */}
      <div className="mt-3 flex items-center justify-between gap-4 lg:mt-1">
        <div className="flex min-w-0 items-center gap-3">
          {logo}
          <h1 className="text-lg font-bold lg:text-2xl">
            {/* The space separates Arabic letters. Bidi isolation keeps the number with its label after a mixed-language title. */}
            {title}{" "}
            <bdi className="ms-1 text-sm font-normal text-fg-muted">{t("count", { count: total, formatted: formatCount(total) })}</bdi>
          </h1>
        </div>
        {tools ? (
          <div className="shrink-0 max-lg:hidden">
            <SortControl variant="menu" options={sortOptions} />
          </div>
        ) : null}
      </div>
      {above}
      {tools ? (
        <div data-listing-toolbar className="sticky z-30 -mx-4 mt-2 grid grid-cols-2 gap-2 bg-brand-soft/85 backdrop-blur-md dark:bg-page/90 px-4 py-2 lg:hidden">
          <FilterSheet source={source} basePath={basePath} state={state} facets={facets} total={total} />
          <SortControl variant="sheet" options={sortOptions} />
        </div>
      ) : null}

      {tools ? (
        <div data-listing-filterbar className="sticky z-30 -mx-6 bg-brand-soft/85 backdrop-blur-md dark:bg-page/90 px-6 py-2 max-lg:hidden">
          <FilterBar basePath={basePath} q={source.q} state={state} facets={facets} />
        </div>
      ) : null}

      <div className="mt-3 mb-4 empty:hidden lg:mt-1 lg:mb-3">
        <ActiveFilters basePath={basePath} q={source.q} state={state} facets={facets} />
      </div>
      <div className={tools ? "mt-3" : "mt-6"}>
        {list.data.length > 0 ? (
          <ProductResults key={listingSearch({ ...state, page: 1 })} source={source} basePath={basePath} state={state} initial={list} />
        ) : filtered ? (
          <div className="flex flex-col items-center py-12 text-center">
            <p className="text-base font-semibold">{t("noMatch")}</p>
            <Link href={listingHref(basePath, withFilters(state, NO_FILTERS), source.q)} className={buttonStyles({ className: "mt-5" })}>
              {t("clearFilters")}
            </Link>
          </div>
        ) : (
          empty
        )}
      </div>
    </div>
  );
}
