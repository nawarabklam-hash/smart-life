import "server-only";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import type { AppLocale } from "@/i18n/routing";
import type { ProductDetail } from "@/lib/api/types";
import { env } from "@/lib/env";
import { links } from "@/lib/links";
import { storeAlternates } from "@/lib/seo";
import { getProduct } from "./services";

/*
 * Product SEO (SRS §7.3, owner's product spec). Built from the cached RETAIL product only, never the
 * trader's: share previews and search engines always see the retail price (SRS §2.7, share tags).
 */

/** "Name · Brand · Category": the description when the owner wrote none. */
function summary(product: ProductDetail): string {
  return [product.name, product.brand?.name, product.category.name].filter(Boolean).join(" · ");
}

function displayVariant(product: ProductDetail) {
  return product.variants.find((variant) => variant.id === product.display_variant_id) ?? product.variants[0];
}

/**
 * Title, description, canonical without `?variant=`, language alternates, and share tags with the
 * first picture. A hidden product is `noindex` (SRS §2.3); a missing one is the 404 page.
 */
export async function generateProductMetadata(slug: string, locale: AppLocale): Promise<Metadata> {
  const result = await getProduct(slug, locale);
  if (result.status === "missing") return {};
  if (result.status === "unavailable") {
    const t = await getTranslations("Product");
    return { title: t("unavailableTitle"), robots: { index: false, follow: true } };
  }

  const { product } = result;
  const title = product.seo.title || [product.name, product.brand?.name].filter(Boolean).join(" - ");
  const description = product.seo.description || summary(product);
  const image = product.images[0];
  const variant = displayVariant(product);

  return {
    title,
    description,
    alternates: storeAlternates(locale, links.product(product.slug)),
    openGraph: {
      type: "website",
      title,
      description,
      url: `/${locale}${links.product(product.slug)}`,
      images: image ? [{ url: image.lg, width: image.width ?? undefined, height: image.height ?? undefined, alt: product.name }] : undefined,
    },
    // Pounds, like the page (owner's decision: no dollar in the store). None before a first exchange rate.
    other: variant?.price_syp ? { "product:price:amount": variant.price_syp, "product:price:currency": "SYP" } : undefined,
  };
}

/**
 * schema.org Product with an Offer (retail price in Syrian pounds, as the page shows it, and
 * availability; no offer before a first exchange rate), pictures and brand, plus the
 * breadcrumb trail. Escapes "<" so the JSON cannot close its <script>.
 */
export function productJsonLd(product: ProductDetail, locale: AppLocale): string {
  const url = (path: string) => new URL(`/${locale}${path}`, env.NEXT_PUBLIC_SITE_URL).toString();
  const variant = displayVariant(product);
  const trail = [product.category.parent, product.category].filter((each) => each != null);

  const data = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Product",
        name: product.name,
        description: product.seo.description || summary(product),
        url: url(links.product(product.slug)),
        image: product.images.map((image) => image.lg),
        ...(product.model_number ? { mpn: product.model_number } : {}),
        ...(product.brand ? { brand: { "@type": "Brand", name: product.brand.name } } : {}),
        ...(variant?.price_syp
          ? {
              offers: {
                "@type": "Offer",
                url: url(links.product(product.slug)),
                price: variant.price_syp,
                priceCurrency: "SYP",
                availability: product.is_available ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
              },
            }
          : {}),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: trail.map((each, i) => ({ "@type": "ListItem", position: i + 1, name: each.name, item: url(links.category(each.slug)) })),
      },
    ],
  };
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
