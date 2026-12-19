"use client";

import { useLocale, useTranslations } from "next-intl";
import type { MouseEvent } from "react";
import { ProductCard } from "@/components/product/ProductCard";
import { Link } from "@/i18n/navigation";
import { isApiError } from "@/lib/api/errors";
import type { ListResponse, ProductCard as Card } from "@/lib/api/types";
import { formatCount } from "@/lib/format";
import { listingHref, type ListingState } from "@/lib/listing";
import { useProductPages, type ListingSource } from "./hooks";
import { productGrid } from "./toolbar-styles";

/** Sizes of a card's picture: two a row on phones, up to five on desktop. */
export const CARD_SIZES = "(min-width: 1280px) 240px, (min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw";

/**
 * The products of a list (owner's category spec): two a row on phones, three from 768px, four
 * from 1024px and five from 1280px. Under them "Showing X of N" and "Show more", which adds the next page below and
 * writes its number in the address. The button is a real link to that page (`?page=2`), so search
 * engines reach every page; a list opened past page 1 links back to the page before.
 */
export function ProductResults({
  source,
  basePath,
  state,
  initial,
}: {
  source: ListingSource;
  basePath: string;
  state: ListingState;
  initial: ListResponse<Card>;
}) {
  const t = useTranslations("Listing");
  const errors = useTranslations("Errors");
  const locale = useLocale();
  const pages = useProductPages({ source, state, initial });

  const loaded = pages.data.pages;
  const last = loaded[loaded.length - 1];
  const total = last.meta.total;
  // A product can move between pages while someone reads (a new one published): shown once.
  const seen = new Set<number>();
  const products = loaded.flatMap((page) => page.data).filter((product) => !seen.has(product.id) && Boolean(seen.add(product.id)));
  const shown = Math.min(last.meta.page * last.meta.per_page, total);
  const nextHref = pages.hasNextPage ? listingHref(basePath, { ...state, page: last.meta.page + 1 }, source.q) : null;
  const firstPage = initial.meta.page;

  const showMore = async (event: MouseEvent<HTMLAnchorElement>) => {
    // A modified click (new tab) opens the page itself.
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0 || !nextHref) return;
    event.preventDefault();
    const result = await pages.fetchNextPage();
    // The address now names the last page shown, so a shared link or a reload lands near here.
    if (!result.isError) window.history.replaceState(null, "", `/${locale}${nextHref}`);
  };

  return (
    <div>
      {firstPage > 1 ? (
        <Link
          href={listingHref(basePath, { ...state, page: firstPage - 1 }, source.q)}
          className="mb-4 inline-flex min-h-10 items-center text-sm font-semibold text-primary hover:text-primary-hover hover:underline"
        >
          {t("previousPage")}
        </Link>
      ) : null}
      <ul className={productGrid}>
        {products.map((product, index) => (
          <li key={product.id} className="flex">
            <ProductCard product={product} sizes={CARD_SIZES} priority={index < 2 && firstPage === 1} className="w-full" />
          </li>
        ))}
      </ul>
      <div className="mt-8 flex flex-col items-center gap-3 text-center">
        <p className="text-sm text-fg-muted">{t("shownOf", { shown: formatCount(shown), total: formatCount(total) })}</p>
        {pages.isFetchNextPageError ? (
          <p role="alert" className="text-sm font-semibold text-danger">
            {isApiError(pages.error) && pages.error.status === 429 ? t("throttled") : errors("errorText")}
          </p>
        ) : null}
        {nextHref ? (
          <Link
            href={nextHref}
            prefetch={false}
            onClick={showMore}
            aria-busy={pages.isFetchingNextPage}
            className="inline-flex min-h-11 items-center justify-center rounded-full border border-primary px-8 text-sm font-semibold text-primary transition-colors hover:bg-brand-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary aria-busy:pointer-events-none aria-busy:opacity-60"
          >
            {pages.isFetchingNextPage ? t("loadingMore") : t("showMore")}
          </Link>
        ) : null}
      </div>
    </div>
  );
}
