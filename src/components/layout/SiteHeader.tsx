import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { AccountMenuFallback } from "@/features/account/components/AccountMenu";
import { HeaderAccount } from "@/features/account/components/HeaderAccount";
import { getStoreToken } from "@/features/account/session";
import { HeaderCartButton } from "@/features/cart/components/CartLinks";
import { HeaderOrdersButton } from "@/features/orders/components/HeaderOrdersButton";
import { LogoHorizontal } from "@/components/ui/LogoHorizontal";
import { BrandIcon } from "@/components/ui/BrandIcon";
import { CategoryMark } from "@/components/product/CategoryMark";
import { getCategoryTree } from "@/features/categories/services";
import { getPublicSettings } from "@/features/settings/services";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { links, whatsappLink } from "@/lib/links";
import { cn } from "@/lib/utils";
import { CategoryChips } from "./CategoryChips";
import { HeaderFrame } from "./HeaderFrame";
import { LanguageSwitch } from "./LanguageSwitch";
import { SearchBox } from "./SearchBox";
import { ThemeToggle } from "./ThemeToggle";

const container = "mx-auto w-full max-w-7xl px-4 lg:px-6";

/**
 * "My orders" (owner, 2026-12-22), only with a session cookie (reading it is per request, so it
 * streams inside <Suspense>); the button itself shows once the customer has an order.
 */
async function HeaderOrders({ className, iconClassName }: { className?: string; iconClassName?: string }) {
  if (!(await getStoreToken())) return null;
  return <HeaderOrdersButton className={className} iconClassName={iconClassName} />;
}

/**
 * Store header (owner's store-shell spec). Phone: logo + language, then the search box, then the
 * categories, each an icon with its name. Desktop: logo, search, then WhatsApp, mode, language, the cart and the account,
 * then the category bar. Data is the cached public settings and category tree.
 */
export async function SiteHeader({ locale }: { locale: AppLocale }) {
  const [t, settings, categories] = await Promise.all([
    getTranslations("Shell"),
    getPublicSettings(locale),
    getCategoryTree(locale),
  ]);
  const whatsapp = whatsappLink(settings.store.whatsapp);

  const hasCategories = categories.length > 0;
  // Light mode (owner, 2026-12-17): always on a light blue disc, darker under the mouse, a small press.
  // Dark mode keeps the earlier look.
  const toolButton =
    "grid size-10 place-items-center rounded-full bg-brand-soft text-primary transition-[background-color,scale] duration-150 hover:bg-brand-soft-hover active:scale-96 focus-visible:outline-2 focus-visible:outline-primary motion-reduce:transition-none dark:bg-transparent dark:text-fg dark:hover:bg-surface-muted";

  return (
    <HeaderFrame>
      {/*
        Desktop (owner, 2026-12-17): logo, search (the only part that shrinks), flexible space,
        tools. No line under the header: a soft shadow once the page scrolls, under the lowest
        visible row (this one when the category row is hidden or absent).
      */}
      <div
        className={cn(
          "bg-surface",
          hasCategories
            ? "lg:group-data-[scrolled=true]:group-data-[hidden=true]:shadow-header lg:dark:group-data-[scrolled=true]:group-data-[hidden=true]:shadow-header-dark"
            : "lg:group-data-[scrolled=true]:shadow-header lg:dark:group-data-[scrolled=true]:shadow-header-dark",
        )}
      >
        <div className={`${container} flex h-14 items-center gap-2 lg:h-18 lg:gap-6`}>
          <Link href={links.home()} className="shrink-0 rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary">
            <LogoHorizontal className="h-7 lg:h-8" title={settings.store.name} />
          </Link>
          <div className="max-w-160 min-w-55 flex-auto max-lg:hidden">
            <SearchBox locale={locale} size="desktop" whatsapp={whatsapp} />
          </div>
          <div className="flex-1 lg:hidden" />
          <Suspense fallback={null}>
            {/* Phone (owner, 2026-12-22): an 18px box and 13px text, 44px to press, 8px before EN. */}
            <HeaderOrders className="gap-1.5 text-[0.8125rem] lg:hidden" iconClassName="size-4.5" />
          </Suspense>
          <LanguageSwitch variant="short" className="lg:hidden" />
          <div className="ms-auto flex shrink-0 items-center gap-1 max-lg:hidden">
            {whatsapp ? (
              <a href={whatsapp} target="_blank" rel="noopener noreferrer" aria-label={t("whatsappLabel")} className={toolButton}>
                <BrandIcon name="whatsapp" />
              </a>
            ) : null}
            <ThemeToggle className={toolButton} />
            <LanguageSwitch
              variant="long"
              className="min-h-10 bg-brand-soft px-4 font-bold text-primary-on-soft hover:bg-brand-soft-hover dark:bg-transparent dark:font-semibold dark:text-fg dark:hover:bg-surface-muted"
            />
            {/* Owner, 2026-12-22: the line, then My orders, the cart and the account. */}
            <span className="mx-1 h-6 w-px bg-border" aria-hidden />
            <Suspense fallback={null}>
              <HeaderOrders
                iconClassName="size-5"
                className="min-h-10 gap-1.5 bg-brand-soft px-4 font-bold text-primary-on-soft hover:bg-brand-soft-hover dark:bg-transparent dark:font-semibold dark:text-fg dark:hover:bg-surface-muted"
              />
            </Suspense>
            <HeaderCartButton className={toolButton} />
            {/* Per request (the session cookie), so it streams in. */}
            <Suspense fallback={<AccountMenuFallback />}>
              <HeaderAccount locale={locale} />
            </Suspense>
          </div>
        </div>
      </div>
      <div className="border-b border-transparent bg-surface px-4 pb-1 transition-colors group-data-[hidden=true]:border-border lg:hidden">
        <SearchBox locale={locale} size="mobile" whatsapp={whatsapp} />
      </div>
      {hasCategories ? (
        // Fades from the white header into the page's blue (owner, 2026-12-31), so there is no hard edge at the
        // top of the page. On phones the line under it comes back once the page scrolls under the header.
        <div className="border-b border-transparent bg-linear-to-b bg-origin-border from-surface to-brand-soft group-data-[scrolled=true]:border-border dark:border-border dark:to-page transition-opacity duration-200 motion-reduce:transition-none group-data-[hidden=true]:invisible group-data-[hidden=true]:opacity-0 lg:border-b-0 lg:group-data-[scrolled=true]:shadow-header lg:dark:group-data-[scrolled=true]:shadow-header-dark">
          <div className="mx-auto w-full max-w-7xl lg:px-6">
            <CategoryChips
              categories={categories.map((category) => ({
                id: category.id,
                slug: category.slug,
                name: category.name,
                icon: <CategoryMark category={category} size="lg" />,
              }))}
            />
          </div>
        </div>
      ) : null}
    </HeaderFrame>
  );
}
