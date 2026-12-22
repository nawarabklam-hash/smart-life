import "server-only";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import type { AppLocale } from "@/i18n/routing";
import { links } from "@/lib/links";
import { activeFilterCount, CATEGORY_SORTS, filtersOf, parseListing, toSearchParams } from "@/lib/listing";
import { listingSeo } from "@/lib/seo";
import { getBrand } from "./services";

/**
 * Brand SEO (SRS §7.3, owner's brand spec): the owner's SEO title and description, else
 * "{name} | Smart Life" (the layout's title template adds the store name) and a default line. The
 * canonical keeps only the page number; a filtered or sorted list is `noindex, follow`.
 * A missing brand is the 404 page.
 */
export async function generateBrandMetadata(
  slug: string,
  locale: AppLocale,
  searchParams: Record<string, string | string[] | undefined>,
): Promise<Metadata> {
  const brand = await getBrand(slug, locale);
  if (!brand) return {};
  const t = await getTranslations("Listing");
  const state = { ...parseListing(toSearchParams(searchParams), CATEGORY_SORTS), brands: [] };
  const title = brand.seo.title || brand.name;
  const description = brand.seo.description || t("brandDescription", { name: brand.name });

  return {
    title,
    description,
    ...listingSeo(locale, links.brand(brand.slug), state.page, activeFilterCount(filtersOf(state)) > 0 || state.sort !== null),
    openGraph: {
      type: "website",
      title,
      description,
      url: `/${locale}${links.brand(brand.slug)}`,
      images: brand.logo ? [{ url: brand.logo.lg, alt: brand.name }] : undefined,
    },
  };
}
