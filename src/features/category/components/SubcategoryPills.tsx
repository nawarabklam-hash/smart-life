import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { CategoryPage } from "@/lib/api/types";
import { links } from "@/lib/links";
import { cn } from "@/lib/utils";

/**
 * The sub-categories as outlined pills that scroll sideways (owner's category spec), unlike the
 * header's filled category pills. "All" first: on a main category that is the category
 * itself, chosen; on a sub-category the pills are its parent's, with this one chosen. The chosen
 * pill is light blue with a 1.5px blue edge (a ring: a 1.5px border shows as 1px in Chrome). Nothing when there are no sub-categories.
 * The pills open a plain list: filters belong to the list they were set on.
 */
export async function SubcategoryPills({ category, parent }: { category: CategoryPage; parent: CategoryPage | null }) {
  const t = await getTranslations("Listing");
  const owner = category.children.length > 0 ? category : parent;
  if (!owner || owner.children.length === 0) return null;

  const pills = [
    { id: owner.id, label: t("all"), href: links.category(owner.slug), active: owner.id === category.id },
    ...owner.children.map((child) => ({ id: child.id, label: child.name, href: links.category(child.slug), active: child.id === category.id })),
  ];

  return (
    <nav aria-label={t("subcategories")} className="-mx-4 mt-3 lg:mx-0 lg:mt-1">
      {/* Side space on the first and last pill (Safari drops a scroll container's end padding). */}
      <ul className="flex gap-2 overflow-x-auto overscroll-x-contain py-1 [scrollbar-width:none] lg:flex-wrap lg:overflow-visible [&::-webkit-scrollbar]:hidden">
        {pills.map((pill) => (
          <li key={pill.id} className="shrink-0 first:ps-4 last:pe-4 lg:first:ps-0 lg:last:pe-0">
            <Link
              href={pill.href}
              aria-current={pill.active ? "page" : undefined}
              className={cn(
                "inline-flex h-8.5 items-center whitespace-nowrap rounded-full px-3.5 text-[13px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
                pill.active
                  ? "bg-brand-soft font-bold text-primary-on-soft ring-[1.5px] ring-primary ring-inset"
                  : "border border-control-border text-fg hover:bg-surface-muted",
              )}
            >
              {pill.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
