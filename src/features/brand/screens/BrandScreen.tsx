import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { ListingView } from "@/components/listing/ListingView";
import { BrandMark } from "@/components/product/BrandMark";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { buttonStyles } from "@/components/ui/button-styles";
import { facetsQuery, getFacetsForVisitor, getProductsForVisitor } from "@/features/listing/services";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { env } from "@/lib/env";
import { links } from "@/lib/links";
import { apiQuery, CATEGORY_SORTS, parseListing, toSearchParams } from "@/lib/listing";
import { listJsonLd } from "@/lib/seo";
import { brandPath, getBrand } from "../services";

type SearchParams = Record<string, string | string[] | undefined>;

/**
 * /{locale}/b/{slug} (TD §8.1, owner's brand spec): the category page's design for one brand. On
 * top its logo in a 56px circle next to the name, and the number of products. Trail: Home › brand.
 * The same filters without "Brand" (the address's brand[] is ignored), the same sort and pages.
 * No category pills: the contract's brand facets have no categories (BACKEND_REQUESTS).
 * Per request (the address and the price path); retail data cached, a trader's with their token.
 */
export async function BrandScreen({ slug, locale, searchParams }: { slug: string; locale: AppLocale; searchParams: SearchParams }) {
  const state = { ...parseListing(toSearchParams(searchParams), CATEGORY_SORTS), brands: [] };
  const [brand, t] = await Promise.all([getBrand(slug, locale), getTranslations("Listing")]);
  if (!brand) notFound();

  const query = apiQuery(state);
  const cache = { tags: [`brand:${brand.id}`], seconds: 600 };
  const path = brandPath(brand.slug);
  const [list, facets] = await Promise.all([
    getProductsForVisitor(`${path}/products`, locale, query, cache),
    getFacetsForVisitor(`${path}/facets`, locale, facetsQuery(query), cache),
  ]);
  // A page past the last one (an old link): there is no such page.
  if (list.data.length === 0 && state.page > 1) notFound();

  const home = await getTranslations("Shell");
  const trail = [{ label: home("home"), href: links.home() }, { label: brand.name }];

  return (
    <>
      <ListingView
        title={brand.name}
        logo={<BrandMark brand={brand} sizes="56px" className="size-14" letterClassName="text-2xl" />}
        breadcrumb={<Breadcrumbs label={t("breadcrumb")} items={trail} />}
        empty={
          <div className="flex flex-col items-center py-16 text-center">
            <p className="text-base font-semibold">{t("emptyBrand")}</p>
            <Link href={links.home()} className={buttonStyles({ variant: "secondary", className: "mt-5" })}>
              {t("backHome")}
            </Link>
          </div>
        }
        source={{ products: `${path}/products`, facets: `${path}/facets`, noBrands: true }}
        basePath={links.brand(brand.slug)}
        state={state}
        sorts={CATEGORY_SORTS}
        facets={{ ...facets, brands: [] }}
        list={list}
      />
      {list.data.length > 0 ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: listJsonLd({
              locale,
              siteUrl: env.NEXT_PUBLIC_SITE_URL,
              name: brand.name,
              products: list.data,
              offset: (list.meta.page - 1) * list.meta.per_page,
              trail: [{ name: brand.name, path: links.brand(brand.slug) }],
            }),
          }}
        />
      ) : null}
    </>
  );
}
