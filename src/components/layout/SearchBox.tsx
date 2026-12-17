import Form from "next/form";
import { Search } from "lucide-react";
import { getTranslations } from "next-intl/server";
import type { AppLocale } from "@/i18n/routing";
import { links } from "@/lib/links";

/**
 * The store search box: a GET form to /{locale}/search?q= (TD §8.1). next/form moves there
 * without a full reload. Suggestions come with the search feature.
 * Phone: a pill with the lens at the start. Desktop (owner, 2026-12-17): no lens, a "Search"
 * button inside at the end, the hint on one line.
 */
export async function SearchBox({ locale, size }: { locale: AppLocale; size: "mobile" | "desktop" }) {
  const t = await getTranslations("Shell.search");
  const input =
    "w-full rounded-full border text-base text-fg placeholder:text-fg-muted placeholder:truncate text-ellipsis [&::-webkit-search-cancel-button]:hidden";

  if (size === "desktop") {
    return (
      <Form action={`/${locale}${links.search()}`} role="search" className="relative w-full">
        <input
          type="search"
          name="q"
          required
          enterKeyHint="search"
          aria-label={t("label")}
          placeholder={t("placeholderLong")}
          className={`${input} h-10 border-[1.5px] border-field-border bg-surface ps-4 pe-20 focus:border-primary focus:outline-none dark:border`}
        />
        <button
          type="submit"
          className="absolute end-1 top-1/2 h-8 -translate-y-1/2 rounded-full bg-primary px-4 text-sm font-bold text-on-primary hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          {t("submit")}
        </button>
      </Form>
    );
  }

  return (
    <Form action={`/${locale}${links.search()}`} role="search" className="relative w-full">
      <Search className="pointer-events-none absolute start-4 top-1/2 size-5 -translate-y-1/2 text-fg-muted" aria-hidden />
      <input
        type="search"
        name="q"
        required
        enterKeyHint="search"
        aria-label={t("label")}
        placeholder={t("placeholder")}
        className={`${input} h-11 border-border bg-surface-muted ps-12 pe-4 focus:border-primary focus:bg-surface focus:outline-2 focus:outline-primary/30`}
      />
    </Form>
  );
}
