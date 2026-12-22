import type { Metadata } from "next";
import { routing, type AppLocale } from "@/i18n/routing";
import { links } from "@/lib/links";

/**
 * Canonical URL and language alternates for a store page (SRS §7.3). `path` has no language
 * prefix ("/pages/about"). URLs are relative: `metadataBase` in the store layout makes them absolute.
 */
export function storeAlternates(locale: AppLocale, path: string): Metadata["alternates"] {
  return {
    canonical: localePath(locale, path),
    languages: {
      ...Object.fromEntries(routing.locales.map((other) => [other, localePath(other, path)])),
      "x-default": localePath(routing.defaultLocale, path),
    },
  };
}

/**
 * A store path in one language: "/ar", "/en/c/mobiles". The one builder behind the canonical links
 * and the sitemap, so both always carry exactly the same address.
 */
export function localePath(locale: AppLocale, path: string): string {
  return `/${locale}${path === "/" ? "" : path}`;
}

/**
 * A product list's canonical address and indexing (owner's category spec): the canonical keeps only
 * the page number (`?page=2`), never the filters or the sort, and a list with a filter or a sort on
 * is `noindex, follow` (crawlers still follow its links to the products).
 */
export function listingSeo(locale: AppLocale, path: string, page: number, filteredOrSorted: boolean): Pick<Metadata, "alternates" | "robots"> {
  return {
    alternates: storeAlternates(locale, page > 1 ? `${path}?page=${page}` : path),
    robots: filteredOrSorted ? { index: false, follow: true } : undefined,
  };
}

/**
 * schema.org ItemList of the products shown (their positions count from the page's first one),
 * plus the breadcrumb trail when there is one. Escapes "<" so the JSON cannot close its <script>.
 */
export function listJsonLd({
  locale,
  siteUrl,
  name,
  products,
  offset,
  trail = [],
}: {
  locale: AppLocale;
  siteUrl: string;
  name: string;
  products: ReadonlyArray<{ slug: string; name: string }>;
  offset: number;
  trail?: ReadonlyArray<{ name: string; path: string }>;
}): string {
  const url = (path: string) => new URL(`/${locale}${path}`, siteUrl).toString();
  const graph: object[] = [
    {
      "@type": "ItemList",
      name,
      itemListElement: products.map((product, i) => ({
        "@type": "ListItem",
        position: offset + i + 1,
        url: url(links.product(product.slug)),
        name: product.name,
      })),
    },
  ];
  if (trail.length > 0) {
    graph.push({
      "@type": "BreadcrumbList",
      itemListElement: trail.map((each, i) => ({ "@type": "ListItem", position: i + 1, name: each.name, item: url(each.path) })),
    });
  }
  return JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c");
}

/**
 * The home page's schema.org data (owner's home spec): the store as an Organization (name, logo,
 * social links from the settings) and the WebSite with a SearchAction on the search page.
 * Escapes "<" so the JSON cannot close its <script>.
 */
export function homeJsonLd({ locale, siteUrl, name, social }: { locale: AppLocale; siteUrl: string; name: string; social: string[] }): string {
  const home = new URL(`/${locale}`, siteUrl).toString();
  const data = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${siteUrl}#organization`,
        name,
        url: home,
        logo: new URL("/icon.png", siteUrl).toString(),
        ...(social.length > 0 ? { sameAs: social } : {}),
      },
      {
        "@type": "WebSite",
        name,
        url: home,
        inLanguage: locale,
        publisher: { "@id": `${siteUrl}#organization` },
        potentialAction: {
          "@type": "SearchAction",
          target: { "@type": "EntryPoint", urlTemplate: `${new URL(`/${locale}${links.search()}`, siteUrl).toString()}?q={search_term_string}` },
          "query-input": "required name=search_term_string",
        },
      },
    ],
  };
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
