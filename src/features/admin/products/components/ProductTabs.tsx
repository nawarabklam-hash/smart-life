import { Tabs } from "@/components/admin/Tabs";
import { adminT } from "@/features/admin/i18n";
import { productsHref, type ProductCounts, type ProductsQuery } from "../schemas";

type TabKey = "all" | "visible" | "hidden" | "pending_pricing" | "incomplete";

/** What each tab sets: one of the API's own filters, so a tab is a plain link (SRS §6.5). */
const tabs: { key: TabKey; set: Partial<ProductsQuery> }[] = [
  { key: "all", set: {} },
  { key: "visible", set: { is_visible: true } },
  { key: "hidden", set: { is_visible: false } },
  { key: "pending_pricing", set: { pending_pricing: true } },
  { key: "incomplete", set: { incomplete: true } },
];

/** The tab the URL is on: the first whose filter matches, else "all". */
function activeTab(query: ProductsQuery): TabKey {
  if (query.pending_pricing) return "pending_pricing";
  if (query.incomplete) return "incomplete";
  if (query.is_visible === true) return "visible";
  if (query.is_visible === false) return "hidden";
  return "all";
}

/**
 * Tabs over the products list: all, visible, hidden, awaiting pricing, missing a publish condition.
 * A tab replaces the other tab filters and keeps the search and the chips (category, brand,
 * availability). Each shows its count from the list's own `meta.counts` (REQ8).
 */
export function ProductTabs({ query, counts }: { query: ProductsQuery; counts: ProductCounts }) {
  const t = adminT("Products");
  const base: Partial<ProductsQuery> = { ...query, is_visible: undefined, pending_pricing: undefined, incomplete: undefined, page: 1 };

  return (
    <Tabs
      label={t("tabsLabel")}
      active={activeTab(query)}
      items={tabs.map(({ key, set }) => ({
        key,
        label: t(`tab.${key}`),
        href: productsHref({ ...base, ...set }),
        count: counts[key],
      }))}
    />
  );
}
