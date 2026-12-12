import Link from "next/link";
import { adminT } from "@/features/admin/i18n";
import { cn } from "@/lib/utils";
import { productsHref, type ProductsQuery } from "../schemas";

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
 * availability). No counts per tab: the list returns the total of its own filter only.
 */
export function ProductTabs({ query }: { query: ProductsQuery }) {
  const t = adminT("Products");
  const current = activeTab(query);
  const base: Partial<ProductsQuery> = { ...query, is_visible: undefined, pending_pricing: undefined, incomplete: undefined, page: 1 };

  return (
    <nav aria-label={t("tabsLabel")} className="-mx-4 overflow-x-auto px-4 md:-mx-6 md:px-6">
      <ul className="flex min-w-max gap-1 border-b">
        {tabs.map(({ key, set }) => {
          const active = current === key;
          return (
            <li key={key}>
              <Link
                href={productsHref({ ...base, ...set })}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "-mb-px flex h-11 items-center border-b-2 px-3 text-sm font-medium whitespace-nowrap transition-colors duration-200",
                  active ? "border-primary text-primary" : "border-transparent text-soft-foreground hover:text-foreground",
                )}
              >
                {t(`tab.${key}`)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
