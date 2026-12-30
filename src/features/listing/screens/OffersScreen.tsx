import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { ListingView } from "@/components/listing/ListingView";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { buttonStyles } from "@/components/ui/button-styles";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { links } from "@/lib/links";
import { apiQuery, CATEGORY_SORTS, type ListingState } from "@/lib/listing";
import { facetsQuery, getFacetsForVisitor, getProductsForVisitor } from "../services";

const source = { products: "/products", facets: "/products/facets", offers: true };
const cache = { tags: ["home"], seconds: 60 };

/** All the offers (owner, 2026-12-30): the all-products page with `offers=1` (BACKEND_REQUESTS.md, item 3). */
export async function OffersScreen({ locale, state }: { locale: AppLocale; state: ListingState }) {
  const query = { ...apiQuery(state), offers: true };
  const [list, facets, t, shell] = await Promise.all([
    getProductsForVisitor(source.products, locale, query, cache),
    getFacetsForVisitor(source.facets, locale, facetsQuery(query), cache),
    getTranslations("Listing"),
    getTranslations("Shell"),
  ]);
  if (list.data.length === 0 && state.page > 1) notFound();

  const title = t("offers");
  const trail = [{ label: shell("home"), href: links.home() }, { label: title }];

  return (
    <ListingView
      title={title}
      breadcrumb={<Breadcrumbs label={t("breadcrumb")} items={trail} />}
      empty={
        <div className="py-16 text-center">
          <p className="text-base font-semibold">{t("emptyOffers")}</p>
          <Link href={links.products()} className={buttonStyles({ className: "mt-5" })}>
            {t("emptyOffersAction")}
          </Link>
        </div>
      }
      source={source}
      basePath={links.offers()}
      state={state}
      sorts={CATEGORY_SORTS}
      facets={facets}
      list={list}
    />
  );
}
