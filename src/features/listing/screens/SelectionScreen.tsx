import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import type { ListingSelection } from "@/components/listing/hooks";
import { ListingView } from "@/components/listing/ListingView";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { buttonStyles } from "@/components/ui/button-styles";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { links } from "@/lib/links";
import { apiQuery, BEST_SELLER_SORTS, CATEGORY_SORTS, type ListingState } from "@/lib/listing";
import { facetsQuery, getFacetsForVisitor, getProductsForVisitor } from "../services";

const cache = { tags: ["home"], seconds: 60 };

/** Each selection's page: its address, its sorts (the default first) and its words. */
const pages = {
  offers: { path: links.offers(), sorts: CATEGORY_SORTS, title: "offers", empty: "emptyOffers" },
  best_sellers: { path: links.bestSellers(), sorts: BEST_SELLER_SORTS, title: "bestSellers", empty: "emptyBestSellers" },
} as const;

/**
 * A selection of the catalog as a full list (owner, 2026-12-30): all the offers, or all the best
 * sellers. The all-products page with `offers=1` or `best_sellers=1` (BACKEND_REQUESTS.md, items 3, 7).
 */
export async function SelectionScreen({ only, locale, state }: { only: ListingSelection; locale: AppLocale; state: ListingState }) {
  const page = pages[only];
  const source = { products: "/products", facets: "/products/facets", only };
  const query = { ...apiQuery(state), [only]: true };
  const [list, facets, t, shell] = await Promise.all([
    getProductsForVisitor(source.products, locale, query, cache),
    getFacetsForVisitor(source.facets, locale, facetsQuery(query), cache),
    getTranslations("Listing"),
    getTranslations("Shell"),
  ]);
  if (list.data.length === 0 && state.page > 1) notFound();

  const title = t(page.title);
  const trail = [{ label: shell("home"), href: links.home() }, { label: title }];

  return (
    <ListingView
      title={title}
      breadcrumb={<Breadcrumbs label={t("breadcrumb")} items={trail} />}
      empty={
        <div className="py-16 text-center">
          <p className="text-base font-semibold">{t(page.empty)}</p>
          <Link href={links.products()} className={buttonStyles({ className: "mt-5" })}>
            {t("browseAll")}
          </Link>
        </div>
      }
      source={source}
      basePath={page.path}
      state={state}
      sorts={page.sorts}
      facets={facets}
      list={list}
    />
  );
}
