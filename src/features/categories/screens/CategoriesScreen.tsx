import { ChevronLeft } from "lucide-react";
import { PageTopBar } from "@/components/layout/PageTopBar";
import { PhonePage } from "@/components/layout/PhonePage";
import { getTranslations } from "next-intl/server";
import { SearchBox } from "@/components/layout/SearchBox";
import { CategoryMark } from "@/components/product/CategoryMark";
import { buttonStyles } from "@/components/ui/button-styles";
import { card, pageBlock } from "@/components/ui/card-styles";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import type { CategoryNode } from "@/lib/api/types";
import { getPublicSettings } from "@/features/settings/services";
import { links, whatsappLink } from "@/lib/links";
import { cn } from "@/lib/utils";
import { getCategoryTree } from "../services";

/**
 * /categories (owner, 2026-12-31): the main categories, each its icon with the name next to it, and
 * nothing more; a category's own page has its sub-categories. Phones: one white card with a category a
 * line, under the page's own top bar (Back, "Categories", the search), where the store header steps
 * aside (globals.css, data-page="categories"). Desktop: a card each, four a row.
 * Data: the cached category tree, which hides empty categories (REQ14).
 */
export async function CategoriesScreen({ locale }: { locale: AppLocale }) {
  const [t, categories] = await Promise.all([getTranslations("Categories"), getCategoryTree(locale)]);
  return (
    <PhonePage page="categories">
      <PhoneTopBar locale={locale} title={t("title")} />
      <div className={container}>
        <h1 className="mb-6 text-2xl font-bold max-lg:sr-only">{t("title")}</h1>
        {categories.length === 0 ? <Empty /> : <CategoryList categories={categories} />}
      </div>
    </PhonePage>
  );
}

const container = "mx-auto w-full max-w-7xl px-4 pt-4 lg:px-6 lg:pt-8 lg:pb-16";

async function PhoneTopBar({ locale, title }: { locale: AppLocale; title: string }) {
  const [t, settings] = await Promise.all([getTranslations("Categories"), getPublicSettings(locale)]);
  return (
    <PageTopBar title={title} backLabel={t("back")}>
      <div className="h-13 px-4">
        <SearchBox locale={locale} size="mobile" whatsapp={whatsappLink(settings.store.whatsapp)} />
      </div>
    </PageTopBar>
  );
}

function CategoryList({ categories }: { categories: CategoryNode[] }) {
  return (
    <ul className={cn(card, "overflow-hidden max-lg:divide-y max-lg:divide-border lg:grid lg:grid-cols-4 lg:gap-4 lg:overflow-visible lg:rounded-none lg:border-0 lg:bg-transparent lg:shadow-none")}>
      {categories.map((category) => (
        <li key={category.id}>
          <Link
            href={links.category(category.slug)}
            className="group flex min-h-15 items-center gap-4 px-4 py-3 text-base font-semibold hover:text-primary-on-soft focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary lg:h-full lg:min-h-20 lg:rounded-gallery lg:border lg:border-border lg:bg-surface lg:px-5 lg:shadow-card lg:hover:border-primary dark:lg:shadow-none"
          >
            <CategoryMark category={category} size="lg" className="transition-transform duration-200 ease-out group-hover:scale-110 motion-reduce:transform-none" />
            <span className="min-w-0 flex-1">{category.name}</span>
            <ChevronLeft className="size-5 shrink-0 text-fg-muted ltr:rotate-180" aria-hidden />
          </Link>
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

/** The page while it loads (route loading.tsx): the list on phones and the desktop cards in grey. */
export async function CategoriesLoading({ locale }: { locale: AppLocale }) {
  const [t, tc] = await Promise.all([getTranslations("Errors"), getTranslations("Categories")]);
  return (
    <PhonePage page="categories" role="status">
      <span className="sr-only">{t("loading")}</span>
      <PhoneTopBar locale={locale} title={tc("title")} />
      <div className={container} aria-hidden>
        <div className={cn(pageBlock, "mb-6 h-8 w-32 rounded-md max-lg:hidden")} />
        <div className="grid gap-2 lg:grid-cols-4 lg:gap-4">
          {Array.from({ length: 8 }, (_, index) => (
            <div key={index} className={cn(pageBlock, "h-15 rounded-gallery lg:h-20")} />
          ))}
        </div>
      </div>
    </PhonePage>
  );
}
