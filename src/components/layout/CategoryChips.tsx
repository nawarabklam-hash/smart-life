"use client";

import { ChevronDown } from "lucide-react";
import { useTranslations } from "next-intl";
import { Suspense, useState, type MouseEvent } from "react";
import { Popover } from "@/components/ui/Popover";
import { Link, usePathname } from "@/i18n/navigation";
import type { CategoryNode } from "@/lib/api/types";
import { links } from "@/lib/links";
import { cn } from "@/lib/utils";
import { CategoryBrowser } from "./CategoryBrowser";

/** Above this many main categories, desktop shows "All categories ▾" and the first FIRST_PILLS only. */
const MAX_PILLS = 6;
const FIRST_PILLS = 5;

/**
 * The main categories as pill links, in the server's order (owner's store-shell spec).
 * Phone: every category, scrolling sideways. Desktop: one line, never two (owner's categories spec):
 * up to 6 pills; with more, "All categories ▾" first, then the first 5, and the panel holds them all
 * (the phone browser's column and sub-categories). It opens on click, Enter or Space, and closes with
 * Escape, a click outside or a link followed (Base UI Popover).
 * The current one is filled with `primary`. Reading the URL waits inside <Suspense> (Cache
 * Components): until then the pills show with none selected.
 */
export function CategoryChips({ categories }: { categories: ReadonlyArray<CategoryNode> }) {
  return (
    <Suspense fallback={<ChipList categories={categories} pathname={null} />}>
      <CurrentChips categories={categories} />
    </Suspense>
  );
}

function CurrentChips({ categories }: { categories: ReadonlyArray<CategoryNode> }) {
  return <ChipList categories={categories} pathname={usePathname()} />;
}

function ChipList({ categories, pathname }: { categories: ReadonlyArray<CategoryNode>; pathname: string | null }) {
  const t = useTranslations("Shell");
  const many = categories.length > MAX_PILLS;
  return (
    <nav aria-label={t("categoriesNav")}>
      {/* The side space sits on the first and last pill, not on the scrolling list: Safari drops a
          scroll container's end padding, and the last pill would touch the edge. */}
      <ul className="flex gap-2 overflow-x-auto overscroll-x-contain py-2 [scrollbar-width:none] lg:overflow-hidden [&::-webkit-scrollbar]:hidden">
        {many ? (
          <li className="shrink-0 max-lg:hidden">
            <AllCategories categories={categories} active={pathname === links.categories()} />
          </li>
        ) : null}
        {categories.map((category, index) => {
          const href = links.category(category.slug);
          const active = pathname === href || Boolean(pathname?.startsWith(`${href}/`));
          return (
            <li key={category.id} className={cn("shrink-0 last:pe-4 lg:last:pe-0", index === 0 && "ps-4 lg:ps-0", many && index >= FIRST_PILLS && "lg:hidden")}>
              <Link href={href} aria-current={active ? "page" : undefined} className={chip(active)}>
                {category.name}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function chip(active: boolean) {
  return cn(
    "inline-flex min-h-9 items-center gap-1 whitespace-nowrap rounded-full px-4 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
    // Desktop light mode (owner, 2026-12-17): the current one bold, the others light blue under the mouse.
    active
      ? "bg-primary text-on-primary lg:font-bold dark:lg:font-medium"
      : "bg-surface-muted text-fg hover:bg-border lg:hover:bg-brand-soft dark:lg:hover:bg-border",
  );
}

function AllCategories({ categories, active }: { categories: ReadonlyArray<CategoryNode>; active: boolean }) {
  const t = useTranslations("Shell");
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState(categories[0]);
  // A link inside the panel was followed: close it.
  const closeOnLink = (event: MouseEvent<HTMLDivElement>) => {
    if ((event.target as Element).closest("a")) setOpen(false);
  };
  return (
    <Popover
      open={open}
      onOpenChange={setOpen}
      label={t("allCategories")}
      closeLabel={t("close")}
      triggerClassName={chip(active || open)}
      popupClassName="w-[min(36rem,calc(100vw-2rem))]"
      trigger={
        <>
          {t("allCategories")}
          <ChevronDown className={cn("size-4 transition-transform motion-reduce:transition-none", open && "rotate-180")} aria-hidden />
        </>
      }
    >
      <div className="mt-2 overflow-hidden rounded-b-media border-t border-border" onClick={closeOnLink}>
        <CategoryBrowser
          categories={categories}
          selected={categories.find((category) => category.id === selected.id) ?? categories[0]}
          onSelect={setSelected}
          columnClassName="max-h-[min(28rem,70dvh)] self-stretch"
          contentClassName="max-h-[min(28rem,70dvh)] overflow-y-auto"
        />
      </div>
    </Popover>
  );
}
