"use client";

import { useTranslations } from "next-intl";
import { Suspense } from "react";
import { Link, usePathname } from "@/i18n/navigation";
import { links } from "@/lib/links";
import { cn } from "@/lib/utils";

/**
 * The main categories as pill links, in the server's order (owner's store-shell spec).
 * Phone: every category, scrolling sideways. Desktop: every category, wrapping. No "All" pill
 * (owner, 2026-12-19): it led to the /categories page, which is not built yet.
 * The current one is filled with `primary`. Reading the URL waits inside <Suspense> (Cache
 * Components): until then the pills show with none selected.
 */
type Category = { id: number; slug: string; name: string };

export function CategoryChips({ categories }: { categories: ReadonlyArray<Category> }) {
  return (
    <Suspense fallback={<ChipList categories={categories} pathname={null} />}>
      <CurrentChips categories={categories} />
    </Suspense>
  );
}

function CurrentChips({ categories }: { categories: ReadonlyArray<Category> }) {
  return <ChipList categories={categories} pathname={usePathname()} />;
}

function ChipList({ categories, pathname }: { categories: ReadonlyArray<Category>; pathname: string | null }) {
  const t = useTranslations("Shell");
  return (
    <nav aria-label={t("categoriesNav")}>
      {/* The side space sits on the first and last pill, not on the scrolling list: Safari drops a
          scroll container's end padding, and the last pill would touch the edge. */}
      <ul className="flex gap-2 overflow-x-auto overscroll-x-contain py-2 [scrollbar-width:none] lg:flex-wrap lg:overflow-visible [&::-webkit-scrollbar]:hidden">
        {categories.map((category) => {
          const href = links.category(category.slug);
          const active = pathname === href || Boolean(pathname?.startsWith(`${href}/`));
          return (
            <li key={category.id} className="shrink-0 first:ps-4 last:pe-4 lg:first:ps-0 lg:last:pe-0">
              <Chip href={href} active={active}>
                {category.name}
              </Chip>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function Chip({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "inline-flex min-h-9 items-center whitespace-nowrap rounded-full px-4 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
        // Desktop light mode (owner, 2026-12-17): the current one bold, the others light blue under the mouse.
        active
          ? "bg-primary text-on-primary lg:font-bold dark:lg:font-medium"
          : "bg-surface-muted text-fg hover:bg-border lg:hover:bg-brand-soft dark:lg:hover:bg-border",
      )}
    >
      {children}
    </Link>
  );
}
