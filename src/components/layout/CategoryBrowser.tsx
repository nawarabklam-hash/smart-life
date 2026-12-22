"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { ApiImage } from "@/components/ui/ApiImage";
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
      <ul className={cn("w-24 shrink-0 overflow-y-auto overscroll-contain bg-surface-muted [scrollbar-width:none] [&::-webkit-scrollbar]:hidden", columnClassName)}>
        {categories.map((category) => {
          const active = category.id === selected.id;
          return (
            <li key={category.id}>
              <button
                type="button"
                onClick={() => onSelect(category)}
                aria-current={active ? "true" : undefined}
                className={cn(
                  "relative block w-full px-2 py-3.5 text-center text-xs leading-snug focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary",
                  active ? "bg-surface font-bold text-primary" : "text-fg hover:bg-border/60",
                )}
              >
                {active ? <span className="absolute inset-y-0 start-0 w-0.75 bg-primary" aria-hidden /> : null}
                {category.name}
              </button>
            </li>
          );
        })}
      </ul>
      <div className={cn("min-w-0 flex-1 p-3", contentClassName)}>
        <Link
          href={links.category(selected.slug)}
          className="flex min-h-11 items-center justify-between gap-2 rounded-media bg-brand-soft px-4 py-2.5 text-sm font-bold text-primary-on-soft hover:bg-brand-soft-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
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
                  className="flex min-h-18 w-full flex-col items-center justify-center gap-2 rounded-media bg-surface-muted p-3 text-center text-xs font-bold leading-snug hover:bg-border/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  {child.image ? (
                    <ApiImage image={child.image} alt="" sizes="48px" className="size-12 rounded-thumb object-contain" />
                  ) : null}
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
      <div className={cn("w-24 shrink-0 space-y-7 bg-surface-muted px-3 py-5", columnClassName)}>
        {Array.from({ length: 7 }, (_, index) => (
          <div key={index} className={`${block} mx-auto h-3 w-14`} />
        ))}
      </div>
      <div className="min-w-0 flex-1 p-3">
        <div className={`${block} h-11 rounded-media bg-brand-soft`} />
        <div className="mt-3 grid grid-cols-2 gap-2">
          {Array.from({ length: 6 }, (_, index) => (
            <div key={index} className="h-18 animate-pulse rounded-media bg-surface-muted motion-reduce:animate-none" />
          ))}
        </div>
      </div>
    </div>
  );
}
