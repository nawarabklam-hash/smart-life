import { LayoutGrid, Package } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { categoryIcon } from "@/components/product/category-icons";
import { ApiImage } from "@/components/ui/ApiImage";
import { ScrollRow } from "@/components/ui/ScrollRow";
import { Link } from "@/i18n/navigation";
import type { CategorySummary } from "@/lib/api/types";
import { links } from "@/lib/links";
import { cn } from "@/lib/utils";

/** TEMPORARY: `icon` is BACKEND_REQUESTS.md, item 1, until openapi.yaml has it. */
export type CategoryWithIcon = CategorySummary & { icon?: string | null };

/**
 * The main categories as white tiles under the banners (owner, 2026-12-31): the icon picked in the
 * panel, else the category's picture, else a plain box. "All categories" comes first. A row swiped
 * sideways on phones; on desktop eight a row, with arrows when there are more.
 */
export function CategoryTiles({ categories }: { categories: CategoryWithIcon[] }) {
  const t = useTranslations("Home");
  return (
    <nav aria-label={t("categories")}>
      <ScrollRow previousLabel={t("previous")} nextLabel={t("next")} className="gap-2.5 py-1 lg:gap-4" arrowsClassName="top-1/2">
        <Tile href={links.categories()} name={t("allCategories")} first>
          <LayoutGrid className="size-6.5 lg:size-8" strokeWidth={1.75} aria-hidden />
        </Tile>
        {categories.map((category) => {
          const Icon = categoryIcon(category.icon);
          return (
            <Tile key={category.id} href={links.category(category.slug)} name={category.name}>
              {Icon ? (
                <Icon className="size-6.5 lg:size-8" strokeWidth={1.75} aria-hidden />
              ) : category.image ? (
                <ApiImage image={category.image} alt="" sizes="68px" className="size-full object-cover" />
              ) : (
                <Package className="size-6.5 lg:size-8" strokeWidth={1.75} aria-hidden />
              )}
            </Tile>
          );
        })}
      </ScrollRow>
    </nav>
  );
}

function Tile({ href, name, first = false, children }: { href: string; name: string; first?: boolean; children: ReactNode }) {
  return (
    <li className="w-22 shrink-0 snap-start lg:w-[calc((100%-7rem)/8)]">
      <Link
        href={href}
        className={cn(
          "flex h-full flex-col items-center gap-2 rounded-gallery border p-2.5 text-center text-primary-on-soft shadow-card transition-colors hover:border-primary focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary lg:gap-3 lg:p-4 dark:shadow-none",
          first ? "border-field-border bg-brand-soft" : "border-border bg-surface dark:bg-surface-card",
        )}
      >
        <span className={cn("grid size-13 place-items-center overflow-hidden rounded-full lg:size-17", first ? "bg-surface dark:bg-transparent" : "bg-brand-soft")}>{children}</span>
        <span className={cn("line-clamp-2 text-xs/4.5 font-semibold lg:text-sm/5", first ? "" : "text-fg")}>{name}</span>
      </Link>
    </li>
  );
}
