import Link from "next/link";
import { ArrowDown, ArrowUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { DEFAULT_CUSTOMER_SORT, customersHref, type CustomerSort, type CustomersQuery } from "../schemas";

type SortKey = "orders" | "total" | "created";

/** The sort the list is on: the URL's, else the API's default (newest first). */
export function currentSort(query: CustomersQuery): CustomerSort {
  return query.sort ?? DEFAULT_CUSTOMER_SORT;
}

/**
 * A column header that sorts the list on the server (REQ9, owner's design): an arrow beside the label,
 * the sorted column's label darker. The first click sorts high to low (most orders, biggest purchases,
 * newest); the next click flips it. A plain link, so the sort lives in the URL and works without JS.
 */
export function SortHeader({ label, sortKey, query }: { label: string; sortKey: SortKey; query: CustomersQuery }) {
  const sort = currentSort(query);
  const active = sort === sortKey || sort === `-${sortKey}`;
  const descending = sort.startsWith("-");
  const next: CustomerSort = active && descending ? sortKey : `-${sortKey}`;
  const Arrow = active && !descending ? ArrowUp : ArrowDown;

  return (
    <Link
      href={customersHref({ ...query, sort: next, page: 1 })}
      className={cn(
        "inline-flex items-center gap-1 rounded-sm transition-colors duration-200 hover:text-foreground",
        active ? "text-foreground" : "text-soft-foreground",
      )}
    >
      {label}
      <Arrow className={cn("size-3.5", active ? "opacity-100" : "opacity-40")} aria-hidden />
    </Link>
  );
}
