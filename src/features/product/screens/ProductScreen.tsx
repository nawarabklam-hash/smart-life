import { PhonePage } from "@/components/layout/PhonePage";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { buttonStyles } from "@/components/ui/button-styles";
import { Logo } from "@/components/ui/Logo";
import { getPublicSettings } from "@/features/settings/services";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { links } from "@/lib/links";
import { Breadcrumb } from "../components/Breadcrumb";
import { ProductDescription } from "../components/ProductDescription";
import { ProductDetails } from "../components/ProductDetails";
import { ProductVideoLink } from "../components/ProductVideoLink";
import { ProductTopBar } from "../components/ProductTopBar";
import { ProductView } from "../components/ProductView";
import { SimilarProducts } from "../components/SimilarProducts";
import { productJsonLd } from "../metadata";
import { getProduct, getProductForVisitor } from "../services";
import { initialVariant, viewProduct } from "../variants";

/**
 * /{locale}/p/{slug} (TD §8.1, owner's product spec). Per request (the address and the price path),
 * so it streams inside the route's loading screen: the retail product comes from the cache, an
 * approved trader's from the API with their token. `data-page="product"` swaps the shell's phone
 * header and bottom bar for this page's own (globals.css).
 */
export async function ProductScreen({ slug, locale, variant }: { slug: string; locale: AppLocale; variant: string | string[] | undefined }) {
  const [result, settings] = await Promise.all([getProductForVisitor(slug, locale), getPublicSettings(locale)]);
  if (result.status === "missing") notFound();
  if (result.status === "unavailable") return <ProductUnavailable message={result.message} category={result.category} />;

  const { product } = result;
  // The structured data always carries the retail price, even when a trader is looking (SRS §2.7).
  const retail = product.variants.some((each) => each.price_type === "wholesale") ? await getProduct(slug, locale) : result;
  const fallback = links.category(product.category.slug);
  // An approved trader below the wholesale threshold pays retail (contract: the cart's wholesale_hint),
  // so the page shows each combination's retail price then: the server's public figures, never computed.
  const retailPrices =
    retail !== result && retail.status === "found"
      ? Object.fromEntries(retail.product.variants.map((each) => [each.id, { price_syp: each.price_syp }]))
      : null;

  return (
    <PhonePage page="product" className="max-lg:pb-[calc(5.5rem+env(safe-area-inset-bottom,0px))]">
      <ProductTopBar fallbackHref={fallback} storeName={settings.store.name} />
      <Breadcrumb category={product.category} />
      <div className="mx-auto w-full max-w-7xl lg:px-6">
        <ProductView
          product={viewProduct(product)}
          initialVariantId={initialVariant(product, variant).id}
          retailPrices={retailPrices}
          details={
            <>
              <ProductVideoLink url={product.video_url} />
              <ProductDetails
                locale={locale}
                paymentMethods={settings.payment_methods}
                warranty={product.warranty}
                warrantyPage={settings.pages.some((page) => page.key === "warranty")}
              />
            </>
          }
        />
      </div>
      {product.description_html?.trim() ? <ProductDescription html={product.description_html} /> : null}
      <SimilarProducts products={product.similar} />
      {retail.status === "found" ? (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: productJsonLd(retail.product, locale) }} />
      ) : null}
    </PhonePage>
  );
}

/**
 * A hidden or unpublished product (SRS §2.3, PRODUCT_UNAVAILABLE): the server's message and a link
 * to its category. `noindex` comes from the route's metadata.
 */
async function ProductUnavailable({ message, category }: { message: string; category: { slug: string; name: string } | null }) {
  const [t, errors] = await Promise.all([getTranslations("Product"), getTranslations("Errors")]);
  return (
    <section className="mx-auto flex max-w-xl flex-col items-center px-4 py-16 text-center lg:py-24">
      <Logo withText={false} title="" className="h-24 opacity-15" />
      <h1 className="mt-6 text-xl font-bold lg:text-2xl">{message || t("unavailableTitle")}</h1>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        {category ? (
          <Link href={links.category(category.slug)} className={buttonStyles()}>
            {t("browseCategory", { category: category.name })}
          </Link>
        ) : null}
        <Link href={links.home()} className={buttonStyles({ variant: category ? "ghost" : "primary" })}>
          {errors("backHome")}
        </Link>
      </div>
    </section>
  );
}
