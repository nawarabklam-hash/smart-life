import { getTranslations } from "next-intl/server";
import { LogoHorizontal } from "@/components/ui/LogoHorizontal";
import { BrandIcon } from "@/components/ui/BrandIcon";
import { getCategoryTree } from "@/features/categories/services";
import { getPublicSettings } from "@/features/settings/services";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { links, whatsappLink } from "@/lib/links";
import { CategoryChips } from "./CategoryChips";
import { HeaderFrame } from "./HeaderFrame";
import { LanguageSwitch } from "./LanguageSwitch";
import { SearchBox } from "./SearchBox";
import { ThemeToggle } from "./ThemeToggle";

const container = "mx-auto w-full max-w-7xl px-4 lg:px-6";

/**
 * Store header (owner's store-shell spec). Phone: logo + language, then the search box, then the
 * category pills. Desktop: logo, search, WhatsApp, mode, language and the space kept for the
 * account and cart, then the category bar. Data is the cached public settings and category tree.
 */
export async function SiteHeader({ locale }: { locale: AppLocale }) {
  const [t, settings, categories] = await Promise.all([
    getTranslations("Shell"),
    getPublicSettings(locale),
    getCategoryTree(locale),
  ]);
  const whatsapp = whatsappLink(settings.store.whatsapp);

  return (
    <HeaderFrame>
      <div className="bg-surface">
        <div className={`${container} flex h-14 items-center gap-2 lg:h-18 lg:gap-4`}>
          <Link href={links.home()} className="shrink-0 rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary">
            <LogoHorizontal className="h-7 lg:h-9" title={settings.store.name} />
          </Link>
          <div className="flex flex-1 justify-center max-lg:hidden">
            <div className="w-full max-w-170">
              <SearchBox locale={locale} size="desktop" />
            </div>
          </div>
          <div className="flex-1 lg:hidden" />
          {whatsapp ? (
            <a
              href={whatsapp}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={t("whatsappLabel")}
              className="grid size-11 place-items-center rounded-full text-fg hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-primary max-lg:hidden"
            >
              <BrandIcon name="whatsapp" />
            </a>
          ) : null}
          <ThemeToggle className="max-lg:hidden" />
          <LanguageSwitch variant="short" className="lg:hidden" />
          <LanguageSwitch variant="long" className="max-lg:hidden" />
          {/* Kept for the account and cart (built later), so the header does not shift then. */}
          <div className="w-24 shrink-0 max-lg:hidden" aria-hidden />
        </div>
      </div>
      <div className="border-b border-transparent bg-surface px-4 pb-1 transition-colors group-data-[hidden=true]:border-border lg:hidden">
        <SearchBox locale={locale} size="mobile" />
      </div>
      {categories.length > 0 ? (
        <div className="border-b border-border bg-surface transition-opacity duration-200 motion-reduce:transition-none group-data-[hidden=true]:invisible group-data-[hidden=true]:opacity-0">
          <div className="mx-auto w-full max-w-7xl lg:px-6">
            <CategoryChips categories={categories.map(({ id, slug, name }) => ({ id, slug, name }))} />
          </div>
        </div>
      ) : null}
    </HeaderFrame>
  );
}
