"use client";

import { useTranslations } from "next-intl";
import { Suspense } from "react";
import { Link, usePathname } from "@/i18n/navigation";
import { links } from "@/lib/links";
import { cn } from "@/lib/utils";

/** Up to this many main categories, the desktop bar shows them all; past it, "All categories" + the first 5. */
const DESKTOP_ALL = 6;
const DESKTOP_FIRST = 5;

/**
 * The main categories as pill links, in the server's order (owner's store-shell spec).
 * Phone: "All" first, then every category, scrolling sideways. Desktop: see the constants above.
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
  const many = categories.length > DESKTOP_ALL;
  const allActive = pathname === links.categories();

  return (
    <nav aria-label={t("categoriesNav")}>
      <ul className="flex gap-2 overflow-x-auto overscroll-x-contain px-4 py-2 [scrollbar-width:none] lg:flex-wrap lg:overflow-visible lg:px-0 [&::-webkit-scrollbar]:hidden">
        <li className={many ? undefined : "lg:hidden"}>
          <Chip href={links.categories()} active={allActive}>
            <span className="lg:hidden">{t("allChip")}</span>
            <span className="max-lg:hidden">{t("allCategories")}</span>
          </Chip>
        </li>
        {categories.map((category, index) => {
          const href = links.category(category.slug);
          const active = pathname === href || Boolean(pathname?.startsWith(`${href}/`));
          return (
            <li key={category.id} className={many && index >= DESKTOP_FIRST ? "lg:hidden" : undefined}>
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
