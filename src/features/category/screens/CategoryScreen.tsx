import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { ListingView } from "@/components/listing/ListingView";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { buttonStyles } from "@/components/ui/button-styles";
import { facetsQuery, getFacetsForVisitor, getProductsForVisitor } from "@/features/listing/services";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { env } from "@/lib/env";
import { links } from "@/lib/links";
import { apiQuery, CATEGORY_SORTS, parseListing, toSearchParams } from "@/lib/listing";
import { listJsonLd } from "@/lib/seo";
import { SubcategoryPills } from "../components/SubcategoryPills";
import { categoryPath, getCategory } from "../services";

type SearchParams = Record<string, string | string[] | undefined>;

/**
 * /{locale}/c/{slug} (TD §8.1, owner's category spec): a category's products with filters, sort
 * and pages, all in the address. A main category lists its sub-categories' products too (contract).
 * Per request (the address and the price path), so it streams inside the route's loading screen;
 * the retail data comes from the cache, an approved trader's from the API with their token.
 */
export async function CategoryScreen({ slug, locale, searchParams }: { slug: string; locale: AppLocale; searchParams: SearchParams }) {
  const state = parseListing(toSearchParams(searchParams), CATEGORY_SORTS);
  const [category, t] = await Promise.all([getCategory(slug, locale), getTranslations("Listing")]);
  if (!category) notFound();

  const query = apiQuery(state);
  const cache = { tags: [`category:${category.id}`], seconds: 600 };
  const path = categoryPath(category.slug);
  const [list, facets, parent] = await Promise.all([
    getProductsForVisitor(`${path}/products`, locale, query, cache),
    getFacetsForVisitor(`${path}/facets`, locale, facetsQuery(query), cache),
    // A sub-category shows its sisters, so the pills stay the same across them.
    category.children.length === 0 && category.parent ? getCategory(category.parent.slug, locale) : null,
  ]);
  // A page past the last one (an old link): there is no such page.
  if (list.data.length === 0 && state.page > 1) notFound();

  const home = await getTranslations("Shell");
  // Home, then the server's trail (parent, then this category), this one last and not a link.
  const trail: { label: string; href?: string }[] = [
    { label: home("home"), href: links.home() },
    ...category.breadcrumb.filter((each) => each.id !== category.id).map((each) => ({ label: each.name, href: links.category(each.slug) })),
    { label: category.name },
  ];
  const basePath = links.category(category.slug);

  return (
    <>
      <ListingView
        title={category.name}
        breadcrumb={<Breadcrumbs label={t("breadcrumb")} items={trail} />}
        above={<SubcategoryPills category={category} parent={parent} />}
        empty={
          <div className="flex flex-col items-center py-16 text-center">
            <p className="text-base font-semibold">{t("emptyCategory")}</p>
            <Link href={links.home()} className={buttonStyles({ variant: "secondary", className: "mt-5" })}>
              {t("backHome")}
            </Link>
          </div>
        }
        source={{ products: `${path}/products`, facets: `${path}/facets` }}
        basePath={basePath}
        state={state}
        sorts={CATEGORY_SORTS}
        facets={facets}
        list={list}
      />
      {list.data.length > 0 ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: listJsonLd({
              locale,
              siteUrl: env.NEXT_PUBLIC_SITE_URL,
              name: category.name,
              products: list.data,
              offset: (list.meta.page - 1) * list.meta.per_page,
              trail: category.breadcrumb.map((each) => ({ name: each.name, path: links.category(each.slug) })),
            }),
          }}
        />
      ) : null}
    </>
  );
}
