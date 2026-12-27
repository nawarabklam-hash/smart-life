import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { ListingView } from "@/components/listing/ListingView";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import type { AppLocale } from "@/i18n/routing";
import { links } from "@/lib/links";
import { apiQuery, CATEGORY_SORTS, type ListingState } from "@/lib/listing";
import { facetsQuery, getFacetsForVisitor, getProductsForVisitor } from "../services";

const source = { products: "/products", facets: "/products/facets" };
const cache = { tags: ["home"], seconds: 60 };

export async function AllProductsScreen({ locale, state }: { locale: AppLocale; state: ListingState }) {
  const query = apiQuery(state);
  const [list, facets, t, shell] = await Promise.all([
    getProductsForVisitor(source.products, locale, query, cache),
    getFacetsForVisitor(source.facets, locale, facetsQuery(query), cache),
    getTranslations("Listing"),
    getTranslations("Shell"),
  ]);
  if (list.data.length === 0 && state.page > 1) notFound();

  const title = t("allProducts");
  const trail = [{ label: shell("home"), href: links.home() }, { label: title }];

  return (
    <ListingView
      title={title}
      breadcrumb={<Breadcrumbs label={t("breadcrumb")} items={trail} />}
      empty={<p className="py-16 text-center text-base font-semibold">{t("emptyProducts")}</p>}
      source={source}
      basePath={links.products()}
      state={state}
      sorts={CATEGORY_SORTS}
      facets={facets}
      list={list}
    />
  );
}
