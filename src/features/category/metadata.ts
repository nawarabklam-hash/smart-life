import "server-only";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import type { AppLocale } from "@/i18n/routing";
import { links } from "@/lib/links";
import { activeFilterCount, CATEGORY_SORTS, filtersOf, parseListing, toSearchParams } from "@/lib/listing";
import { listingSeo } from "@/lib/seo";
import { getCategory } from "./services";

/**
 * Category SEO (SRS §7.3, owner's category spec): the owner's SEO title and description, else
 * "{name} | Smart Life" (the layout's title template adds the store name) and a default line. The
 * slug is the same in both languages (one `slug` per category in the contract), so the language
 * alternates swap /ar and /en. A missing category is the 404 page.
 */
export async function generateCategoryMetadata(
  slug: string,
  locale: AppLocale,
  searchParams: Record<string, string | string[] | undefined>,
): Promise<Metadata> {
  const category = await getCategory(slug, locale);
  if (!category) return {};
  const t = await getTranslations("Listing");
  const state = parseListing(toSearchParams(searchParams), CATEGORY_SORTS);
  const title = category.seo.title || category.name;
  const description = category.seo.description || t("categoryDescription", { name: category.name });

  return {
    title,
    description,
    ...listingSeo(locale, links.category(category.slug), state.page, activeFilterCount(filtersOf(state)) > 0 || state.sort !== null),
    openGraph: {
      type: "website",
      title,
      description,
      url: `/${locale}${links.category(category.slug)}`,
      images: category.image ? [{ url: category.image.lg, alt: category.name }] : undefined,
    },
  };
}
