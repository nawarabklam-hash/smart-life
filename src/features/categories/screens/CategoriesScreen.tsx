import { PhonePage } from "@/components/layout/PhonePage";
import { getTranslations } from "next-intl/server";
import { SearchBox } from "@/components/layout/SearchBox";
import { CategoryDisc } from "@/components/product/CategoryDisc";
import { buttonStyles } from "@/components/ui/button-styles";
import { card, pageBlock } from "@/components/ui/card-styles";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import type { CategoryNode } from "@/lib/api/types";
import { getPublicSettings } from "@/features/settings/services";
import { links, whatsappLink } from "@/lib/links";
import { PhoneCategories, PhoneCategoriesSkeleton } from "../components/PhoneCategories";
import { getCategoryTree } from "../services";

/** Sub-category links per desktop card; more adds "View all" (owner's categories spec). */
const DESKTOP_CHILDREN = 6;

/**
 * /categories (owner's categories spec), one page for both widths in the same HTML (CSS picks one),
 * so every category is a real link for crawlers. Phones: the page's own top bar ("Categories", the
 * search under it, no Back: it is a bottom-bar tab) where the store header steps aside (globals.css,
 * data-page="categories"), then the browser. Desktop: every main category as a card in four columns.
 * Data: the cached category tree, which hides empty categories (REQ14).
 */
export async function CategoriesScreen({ locale }: { locale: AppLocale }) {
  const [t, categories] = await Promise.all([getTranslations("Categories"), getCategoryTree(locale)]);
  return (
    <PhonePage page="categories">
      <PhoneTopBar locale={locale} title={t("title")} />
      <div className="mx-auto w-full max-w-7xl lg:px-6 lg:pt-8 lg:pb-16">
        <h1 className="mb-6 text-2xl font-bold max-lg:sr-only">{t("title")}</h1>
        {categories.length === 0 ? (
          <Empty />
        ) : (
          <>
            <div className="lg:hidden">
              <PhoneCategories categories={categories} />
            </div>
            <DesktopGrid categories={categories} />
          </>
        )}
      </div>
    </PhonePage>
  );
}

async function PhoneTopBar({ locale, title }: { locale: AppLocale; title: string }) {
  const settings = await getPublicSettings(locale);
  return (
    <div className="sticky top-0 z-40 bg-surface lg:hidden">
      <p className="flex h-14 items-center px-4 text-base font-bold" aria-hidden>
        {title}
      </p>
      <div className="h-13 px-4">
        <SearchBox locale={locale} size="mobile" whatsapp={whatsappLink(settings.store.whatsapp)} />
      </div>
    </div>
  );
}

async function DesktopGrid({ categories }: { categories: CategoryNode[] }) {
  const t = await getTranslations("Categories");
  return (
    <ul className="grid grid-cols-4 gap-4 max-lg:hidden">
      {categories.map((category) => (
        <li key={category.id} className={`${card} p-5`}>
          <Link href={links.category(category.slug)} className="flex items-center gap-3 rounded-sm text-base font-bold hover:text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
            <CategoryDisc category={category} size="sm" />
            {category.name}
          </Link>
          {category.children.length > 0 ? (
            <ul className="mt-3 space-y-2 text-sm">
              {category.children.slice(0, DESKTOP_CHILDREN).map((child) => (
                <li key={child.id}>
                  <Link href={links.category(child.slug)} className="text-fg-muted hover:text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
                    {child.name}
                  </Link>
                </li>
              ))}
              {category.children.length > DESKTOP_CHILDREN ? (
                <li>
                  <Link href={links.category(category.slug)} className="font-semibold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
                    {t("viewAllShort")}
                  </Link>
                </li>
              ) : null}
            </ul>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

async function Empty() {
  const t = await getTranslations("Categories");
  return (
    <div className="px-4 py-16 text-center">
      <p className="text-base font-semibold">{t("empty")}</p>
      <Link href={links.home()} className={`${buttonStyles({ variant: "primary" })} mt-6`}>
        {t("browseHome")}
      </Link>
    </div>
  );
}

/** The page while it loads (route loading.tsx): the phone browser and the desktop cards in grey. */
export async function CategoriesLoading({ locale }: { locale: AppLocale }) {
  const [t, tc] = await Promise.all([getTranslations("Errors"), getTranslations("Categories")]);
  const block = `${pageBlock} rounded-md`;
  return (
    <PhonePage page="categories" role="status">
      <span className="sr-only">{t("loading")}</span>
      <PhoneTopBar locale={locale} title={tc("title")} />
      <div className="lg:hidden">
        <PhoneCategoriesSkeleton />
      </div>
      <div className="mx-auto w-full max-w-7xl px-6 pt-8 pb-16 max-lg:hidden" aria-hidden>
        <div className={`${block} mb-6 h-8 w-32`} />
        <div className="grid grid-cols-4 gap-4">
          {Array.from({ length: 8 }, (_, index) => (
            <div key={index} className={`${block} h-48 rounded-gallery`} />
          ))}
        </div>
      </div>
    </PhonePage>
  );
}
