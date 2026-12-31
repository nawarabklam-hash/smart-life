"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { CategoryDisc } from "@/components/product/CategoryDisc";
import { card, pageBlock } from "@/components/ui/card-styles";
import { Link } from "@/i18n/navigation";
import type { CategoryNode } from "@/lib/api/types";
import { links } from "@/lib/links";
import { cn } from "@/lib/utils";

/**
 * The category browser (owner's categories spec): the main categories in a 96px column at the start,
 * and next to the selected one a "View all {name}" button and its sub-categories in two columns. A
 * main category with no sub-categories shows the button only. Used by the phone /categories page
 * (selection in the URL) and the desktop header's "All categories" panel (selection in state).
 * The column scrolls on its own when the list is long; the caller sets its height.
 */
export function CategoryBrowser({
  categories,
  selected,
  onSelect,
  columnClassName,
  contentClassName,
}: {
  categories: ReadonlyArray<CategoryNode>;
  selected: CategoryNode;
  onSelect: (category: CategoryNode) => void;
  columnClassName?: string;
  contentClassName?: string;
}) {
  const t = useTranslations("Categories");
  return (
    <div className="flex items-start">
      <ul className={cn("w-24 shrink-0 overflow-y-auto overscroll-contain border-e border-border bg-surface [scrollbar-width:none] [&::-webkit-scrollbar]:hidden", columnClassName)}>
        {categories.map((category) => {
          const active = category.id === selected.id;
          return (
            <li key={category.id}>
              <button
                type="button"
                onClick={() => onSelect(category)}
                aria-current={active ? "true" : undefined}
                className={cn(
                  "relative flex w-full flex-col items-center gap-1.5 px-2 py-3 text-center text-xs leading-snug focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary",
                  active ? "bg-brand-soft font-bold text-primary-on-soft" : "text-fg hover:bg-surface-muted",
                )}
              >
                {active ? <span className="absolute inset-y-0 start-0 w-0.75 bg-primary" aria-hidden /> : null}
                <CategoryDisc category={category} size="sm" className={active ? "bg-surface dark:bg-transparent" : undefined} />
                {category.name}
              </button>
            </li>
          );
        })}
      </ul>
      <div className={cn("min-w-0 flex-1 p-3", contentClassName)}>
        <Link
          href={links.category(selected.slug)}
          className="flex min-h-11 items-center justify-between gap-2 rounded-gallery bg-primary px-4 py-2.5 text-sm font-bold text-on-primary hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <span className="min-w-0">{t("viewAll", { name: selected.name })}</span>
          <ChevronLeft className="size-4.5 shrink-0 ltr:hidden" aria-hidden />
          <ChevronRight className="size-4.5 shrink-0 rtl:hidden" aria-hidden />
        </Link>
        {selected.children.length > 0 ? (
          <ul className="mt-3 grid grid-cols-2 gap-2">
            {selected.children.map((child) => (
              <li key={child.id} className="flex">
                <Link
                  href={links.category(child.slug)}
                  className={cn(card, "flex min-h-18 w-full flex-col items-center gap-2 p-3 text-center text-xs font-bold leading-snug hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary")}
                >
                  <CategoryDisc category={child} size="sm" />
                  <span>{child.name}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </div>
  );
}

/** The browser's shape in grey while the page loads. */
export function CategoryBrowserSkeleton({ columnClassName }: { columnClassName?: string }) {
  const block = "rounded-md bg-border/60 animate-pulse motion-reduce:animate-none";
  return (
    <div className="flex items-start" aria-hidden>
      <div className={cn("w-24 shrink-0 space-y-7 bg-surface px-3 py-5", columnClassName)}>
        {Array.from({ length: 7 }, (_, index) => (
          <div key={index} className={`${block} mx-auto h-3 w-14`} />
        ))}
      </div>
      <div className="min-w-0 flex-1 p-3">
        <div className={`${block} h-11 rounded-gallery`} />
        <div className="mt-3 grid grid-cols-2 gap-2">
          {Array.from({ length: 6 }, (_, index) => (
            <div key={index} className={cn(pageBlock, "h-24 rounded-gallery")} />
          ))}
        </div>
      </div>
    </div>
  );
}
