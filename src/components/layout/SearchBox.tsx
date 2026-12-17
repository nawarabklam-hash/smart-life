import Form from "next/form";
import { Search } from "lucide-react";
import { getTranslations } from "next-intl/server";
import type { AppLocale } from "@/i18n/routing";
import { links } from "@/lib/links";
import { cn } from "@/lib/utils";

/**
 * The store search box: a GET form to /{locale}/search?q= (TD §8.1). next/form moves there
 * without a full reload. Suggestions come with the search feature.
 */
export async function SearchBox({ locale, size }: { locale: AppLocale; size: "mobile" | "desktop" }) {
  const t = await getTranslations("Shell.search");
  return (
    <Form action={`/${locale}${links.search()}`} role="search" className="relative w-full">
      <Search
        className={cn("pointer-events-none absolute top-1/2 size-5 -translate-y-1/2 text-fg-muted", size === "mobile" ? "start-4" : "start-5")}
        aria-hidden
      />
      <input
        type="search"
        name="q"
        required
        enterKeyHint="search"
        aria-label={t("label")}
        placeholder={t("placeholder")}
        className={cn(
          "w-full rounded-full border border-border bg-surface-muted text-fg placeholder:text-fg-muted focus:border-primary focus:bg-surface focus:outline-2 focus:outline-primary/30 [&::-webkit-search-cancel-button]:hidden",
          size === "mobile" ? "h-11 ps-12 pe-4 text-base" : "h-12 ps-13 pe-28 text-base",
        )}
      />
      {size === "desktop" ? (
        <button
          type="submit"
          className="absolute end-1.5 top-1/2 h-9 -translate-y-1/2 rounded-full bg-primary px-5 text-sm font-semibold text-on-primary hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          {t("submit")}
        </button>
      ) : null}
    </Form>
  );
}
