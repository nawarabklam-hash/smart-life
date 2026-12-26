import { getTranslations } from "next-intl/server";
import { CategoryPills } from "@/components/listing/CategoryPills";
import type { CategoryPage } from "@/lib/api/types";
import { links } from "@/lib/links";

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

  return <CategoryPills label={t("subcategories")} pills={pills} />;
}
