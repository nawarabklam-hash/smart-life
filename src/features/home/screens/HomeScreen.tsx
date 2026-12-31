import { Flame, Star, type LucideIcon } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Suspense, type ReactNode } from "react";
import { ProductCard } from "@/components/product/ProductCard";
import { ProductRequestCard } from "@/components/product/ProductRequestCard";
import type { ProductCard as Card } from "@/lib/api/types";
import { getPublicSettings } from "@/features/settings/services";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { env } from "@/lib/env";
import { links } from "@/lib/links";
import { homeJsonLd } from "@/lib/seo";
import { cn } from "@/lib/utils";
import { BannerCarousel } from "../components/BannerCarousel";
import { BrandRow } from "../components/BrandRow";
import { CategoryTiles } from "../components/CategoryTiles";
import { OffersStrip } from "../components/OffersStrip";
import { ReviewRow } from "../components/ReviewRow";
import { StorePromises } from "../components/StorePromises";
import { WelcomeBanner } from "../components/WelcomeBanner";
import { getHomeForVisitor } from "../services";

/** At most 10 featured products (owner's home spec). */
const FEATURED_MAX = 10;
/** Products per category section (owner, 2026-12-30): one row on wide screens, three rows on phones. */
const CATEGORY_MAX = 6;

const section = "mx-auto w-full max-w-7xl px-4 lg:px-6";
const block = "animate-pulse rounded-media bg-surface-muted motion-reduce:animate-none";

/**
 * The home page (owner's home spec, SRS §2.7): products from the first screen, light and fast.
 * Top to bottom (owner, 2026-12-30): banners, category tiles, offers, best sellers, the store's promises,
 * featured products, a section per main category, shop by brand, new arrivals, customer reviews,
 * "ask for a product"; 32px between sections on phones, 48px on desktop. White cards on a light blue
 * page (owner, 2026-12-31; `data-page` hides the header's category pills on phones). A section without data from /home is left out with its title. The
 * product sections link to the full catalog, the offers to all offers, a category's to its page. A
 * product may show in several of them: an offer never leaves its own category. One h1 for screen readers and search engines.
 * The data depends on who is looking (an approved trader sees wholesale prices), so it streams
 * inside <Suspense>, with each section's shape in grey meanwhile.
 */
export async function HomeScreen({ locale }: { locale: AppLocale }) {
  const [t, settings] = await Promise.all([getTranslations("Home"), getPublicSettings(locale)]);
  const social = Object.values(settings.store.social ?? {}).filter((url): url is string => Boolean(url));

  return (
    <div data-page="home" className="bg-linear-to-b from-brand-soft via-page via-40% to-page dark:from-page">
      <h1 className="sr-only">{t("heading")}</h1>
      <Suspense fallback={<HomeSkeleton label={t("loading")} />}>
        <HomeSections locale={locale} />
      </Suspense>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: homeJsonLd({ locale, siteUrl: env.NEXT_PUBLIC_SITE_URL, name: settings.store.name, social }) }}
      />
    </div>
  );
}

async function HomeSections({ locale }: { locale: AppLocale }) {
  const [t, home] = await Promise.all([getTranslations("Home"), getHomeForVisitor(locale)]);
  const featured = home.featured.slice(0, FEATURED_MAX);
  const offers = home.offers ?? [];
  const bestSellers = home.best_sellers ?? [];
  const categorySections = (home.category_sections ?? []).filter((item) => item.products.length > 0);
  const reviews = home.testimonials ?? [];
  const allProducts = { href: links.products(), text: t("viewAllProducts") };

  return (
    <div className="flex flex-col gap-8 pt-4 pb-10 lg:gap-12 lg:pt-6 lg:pb-16">
      {/* The panel's banners, or our welcome banner when there are none (never both). */}
      <div className={cn(section, "max-lg:px-0")}>
        {home.banners.length > 0 ? <BannerCarousel banners={home.banners} siteUrl={env.NEXT_PUBLIC_SITE_URL} /> : <WelcomeBanner locale={locale} />}
      </div>

      {home.categories.length > 0 ? (
        <div className={section}>
          <CategoryTiles categories={home.categories} />
        </div>
      ) : null}

      {offers.length > 0 ? (
        <section className={section}>
          <OffersStrip />
          <ProductGrid products={offers} />
        </section>
      ) : null}

      {bestSellers.length > 0 ? (
        <Section title={t("bestSellers")} icon={Flame} iconClassName="fill-sale/20 text-sale" more={{ href: links.bestSellers(), text: t("viewAll"), label: t("viewAllOf", { name: t("bestSellers") }) }}>
          <ProductGrid products={bestSellers} />
        </Section>
      ) : null}

      <div className={section}>
        <StorePromises />
      </div>

      {featured.length > 0 ? (
        <Section title={t("featured")} more={allProducts}>
          <ProductGrid products={featured} />
        </Section>
      ) : null}

      {categorySections.map(({ category, products }) => (
        <Section
          key={category.id}
          title={category.name}
          more={{ href: links.category(category.slug), text: t("viewAll"), label: t("viewAllOf", { name: category.name }) }}
        >
          <ProductGrid products={products.slice(0, CATEGORY_MAX)} oneRow />
        </Section>
      ))}

      {home.brands.length > 0 ? (
        <Section title={t("brands")}>
          <BrandRow brands={home.brands} />
        </Section>
      ) : null}

      {home.latest.length > 0 ? (
        <Section title={t("latest")} more={allProducts}>
          <ProductGrid products={home.latest} />
        </Section>
      ) : null}

      {reviews.length > 0 ? (
        <section className={section}>
          <div className="mb-5 text-center lg:mb-7">
            <h2 className="flex items-center justify-center gap-2 text-2xl/9 font-bold lg:text-3xl/11">
              <Star className="size-7 fill-primary text-primary" aria-hidden />
              {t("reviews")}
            </h2>
            <p className="mt-1 text-sm/6 lg:text-base/7">{t("reviewsLine")}</p>
          </div>
          <ReviewRow reviews={reviews} />
        </section>
      ) : null}

      <div className={section}>
        <ProductRequestCard />
      </div>
    </div>
  );
}

/**
 * The home's one product grid (owner, 2026-12-22), for every product section alike: the
 * same card at the same size everywhere on the page. Two columns on phones, five on small desktops
 * (1024-1279px, so a card never gets too narrow), six from 1280px; a short
 * list keeps the column width and starts at the inline start (never stretched to fill the row).
 * `oneRow`: on small desktops the sixth product is left out instead of sitting alone on a second row.
 */
function ProductGrid({ products, oneRow = false }: { products: Card[]; oneRow?: boolean }) {
  return (
    <ul className="grid grid-cols-2 gap-3 lg:grid-cols-5 lg:gap-x-5 lg:gap-y-8 xl:grid-cols-6">
      {products.map((product) => (
        <li key={product.id} className={cn("flex", oneRow && "lg:max-xl:nth-6:hidden")}>
          <ProductCard product={product} className="w-full" sizes="(min-width: 1280px) 190px, (min-width: 1024px) 19vw, 50vw" />
        </li>
      ))}
    </ul>
  );
}

/** A titled section: the title at the start, with an icon when it has one. */
function Section({
  title,
  icon: Icon,
  iconClassName,
  more,
  children,
}: {
  title: string;
  icon?: LucideIcon;
  iconClassName?: string;
  more?: { href: string; text: string; label?: string };
  children: ReactNode;
}) {
  return (
    <section className={section}>
      <div className="mb-3 flex items-center justify-between gap-3 lg:mb-4">
        <h2 className="flex items-center gap-2 text-lg font-bold lg:text-2xl">
          {Icon ? <Icon className={cn("size-6 shrink-0 lg:size-7", iconClassName)} aria-hidden /> : null}
          {title}
        </h2>
        {more ? (
          <Link href={more.href} aria-label={more.label} className="shrink-0 rounded-sm text-sm font-semibold text-primary-on-soft hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
            {more.text}
          </Link>
        ) : null}
      </div>
      {children}
    </section>
  );
}

/** The sections' shapes in grey: a banner, a row of tiles, a row of cards, a grid of cards. */
function HomeSkeleton({ label }: { label: string }) {
  return (
    <div role="status" aria-label={label} className="flex flex-col gap-8 pt-4 pb-10 lg:gap-12 lg:pt-6 lg:pb-16">
      <div className={section} aria-hidden>
        <div className={`${block} aspect-video rounded-gallery lg:aspect-3/1 lg:rounded-banner`} />
      </div>
      <div className={section} aria-hidden>
        <div className="flex gap-2.5 overflow-hidden py-1 lg:gap-4">
          {Array.from({ length: 8 }, (_, index) => (
            <div key={index} className={`${block} h-27 w-22 shrink-0 rounded-gallery lg:h-35 lg:w-[calc((100%-7rem)/8)]`} />
          ))}
        </div>
      </div>
      <div className={section} aria-hidden>
        <div className={`${block} mb-4 h-5 w-36 rounded-md`} />
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-5 lg:gap-5 xl:grid-cols-6">
          {Array.from({ length: 6 }, (_, index) => (
            <CardShape key={index} className={index >= 5 ? "max-xl:hidden" : index >= 2 ? "max-lg:hidden" : undefined} />
          ))}
        </div>
      </div>
      <div className={section} aria-hidden>
        <div className={`${block} mb-4 h-5 w-28 rounded-md`} />
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-5 lg:gap-5 xl:grid-cols-6">
          {Array.from({ length: 12 }, (_, index) => (
            <CardShape key={index} className={index >= 6 ? "max-lg:hidden" : undefined} />
          ))}
        </div>
      </div>
    </div>
  );
}

function CardShape({ className }: { className?: string }) {
  return (
    <div className={cn("space-y-2", className)}>
      <div className={`${block} aspect-square`} />
      <div className={`${block} h-3 w-3/4 rounded-md`} />
      <div className={`${block} h-3 w-1/2 rounded-md`} />
    </div>
  );
}
