import type { Query } from "@/lib/api/query";

/*
 * Product lists with filters, sort and pages (category and search pages, owner's category spec).
 * Everything lives in the URL, so a link opens on the same result and the browser's Back works.
 * The URL uses the API's own names (CLAUDE.md). No price filter (owner's decision, 2026-12-19).
 * Pure functions: the server screens and the client filter panels share them.
 */

/** One page of products, the same on the server and in "Show more" so the pages line up. */
export const PER_PAGE = 24;

export const CATEGORY_SORTS = ["newest", "price_asc", "price_desc"] as const;
export const SEARCH_SORTS = ["relevance", "newest", "price_asc", "price_desc"] as const;
/** "best_selling" is that page's default: no `sort` is sent, and the server keeps its own ranking. */
export const BEST_SELLER_SORTS = ["best_selling", "newest", "price_asc", "price_desc"] as const;
export type SortKey = (typeof SEARCH_SORTS)[number] | (typeof BEST_SELLER_SORTS)[number];

export type Filters = {
  /** Brand ids, combined with OR by the server. */
  brands: number[];
  /** In stock only. */
  available: boolean;
  /** Option value ids by option type id (`opt[1][]=5`). */
  options: Record<string, number[]>;
};

export type ListingState = Filters & {
  /** Brand category id or slug, when the list is scoped to one category. */
  category?: string;
  /** null: the page's default (newest for a category, relevance for a search). */
  sort: SortKey | null;
  page: number;
};

export const NO_FILTERS: Filters = { brands: [], available: false, options: {} };

/** Anything URLSearchParams-like: the browser's `useSearchParams()` or our server-side copy. */
type ReadParams = Pick<URLSearchParams, "getAll" | "get" | "keys">;

/** Next's `searchParams` object as URLSearchParams, so the server and the browser read the URL the same way. */
export function toSearchParams(record: Record<string, string | string[] | undefined>): URLSearchParams {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(record)) {
    for (const each of Array.isArray(value) ? value : value === undefined ? [] : [value]) params.append(key, each);
  }
  return params;
}

const OPTION_KEY = /^opt\[(\d{1,9})\]\[\]$/;
const MAX_IDS = 50;
const MAX_PAGE = 1000;

/**
 * The list state in the URL. Anything malformed is dropped quietly (a hand-edited link still opens
 * a page), and `sorts` is the page's list: a sort it does not offer is ignored.
 */
export function parseListing(params: ReadParams, sorts: ReadonlyArray<SortKey>): ListingState {
  const options: Record<string, number[]> = {};
  for (const key of new Set(params.keys())) {
    const match = OPTION_KEY.exec(key);
    if (!match) continue;
    const ids = idsOf(params.getAll(key));
    if (ids.length > 0) options[match[1]] = ids;
  }
  const sort = params.get("sort");
  const page = wholeNumber(params.get("page"));

  return {
    brands: idsOf(params.getAll("brand[]")),
    available: params.get("available") === "1",
    options,
    sort: sorts.includes(sort as SortKey) ? (sort as SortKey) : null,
    page: page && page >= 1 ? Math.min(page, MAX_PAGE) : 1,
  };
}

function idsOf(values: string[]): number[] {
  const ids = values.map(wholeNumber).filter((id): id is number => id !== null && id > 0);
  return [...new Set(ids)].slice(0, MAX_IDS);
}

function wholeNumber(value: string | null): number | null {
  if (value === null || !/^\d{1,12}$/.test(value)) return null;
  return Number(value);
}

/**
 * The URL's query string for a state ("?brand[]=3&page=2", or "" when there is nothing). The first
 * page and the default sort are left out, so each result has one address. `q` is the search text.
 */
export function listingSearch(state: ListingState, q?: string): string {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (state.category) params.set("category", state.category);
  for (const id of state.brands) params.append("brand[]", String(id));
  if (state.available) params.set("available", "1");
  for (const [typeId, ids] of Object.entries(state.options)) {
    for (const id of ids) params.append(`opt[${typeId}][]`, String(id));
  }
  if (state.sort) params.set("sort", state.sort);
  if (state.page > 1) params.set("page", String(state.page));
  const text = params.toString();
  return text ? `?${text}` : "";
}

/** Filters changed: back to the first page, the sort kept. */
export function withFilters(state: ListingState, filters: Filters): ListingState {
  return { ...state, ...filters, page: 1 };
}

export function filtersOf(state: ListingState): Filters {
  const { brands, available, options } = state;
  return { brands, available, options };
}

/** How many filters are on: each brand, each option value and "in stock" count one. */
export function activeFilterCount(filters: Filters): number {
  const optionCount = Object.values(filters.options).reduce((sum, ids) => sum + ids.length, 0);
  return filters.brands.length + optionCount + (filters.available ? 1 : 0);
}

/** The API query for a state (contract: brand[], available, opt, sort, page, per_page). */
export function apiQuery(state: Filters & Partial<Pick<ListingState, "category" | "sort" | "page">>, perPage = PER_PAGE): Query {
  return {
    category: state.category,
    "brand[]": state.brands,
    available: state.available,
    opt: state.options,
    sort: state.sort ?? undefined,
    page: state.page && state.page > 1 ? state.page : undefined,
    per_page: perPage,
  };
}

/** A list page's address for a state: `basePath` is the route without the language ("/c/mobiles", "/search"). */
export function listingHref(basePath: string, state: ListingState, q?: string): string {
  return `${basePath}${listingSearch(state, q)}`;
}
