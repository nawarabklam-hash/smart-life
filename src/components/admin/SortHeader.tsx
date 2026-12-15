import Link from "next/link";
import { ArrowDown, ArrowUp } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * A column header that sorts a list on the server (owner's design): an arrow beside the label, the
 * sorted column's label darker. The first click sorts high to low (most orders, biggest purchases,
 * newest); the next click flips it. A plain link, so the sort lives in the URL and works without JS.
 * `sort` is the list's current sort ("-orders", "total"...), undefined on the API's default order.
 */
export function SortHeader<K extends string>({
  label,
  sortKey,
  sort,
  href,
}: {
  label: string;
  sortKey: K;
  sort: string | undefined;
  href: (next: K | `-${K}`) => string;
}) {
  const active = sort === sortKey || sort === `-${sortKey}`;
  const descending = sort?.startsWith("-") ?? false;
  const next: K | `-${K}` = active && descending ? sortKey : `-${sortKey}`;
  const Arrow = active && !descending ? ArrowUp : ArrowDown;

  return (
    <Link
      href={href(next)}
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

/** aria-sort for a header: which column the list is sorted by, for screen readers. */
export function ariaSort(sortKey: string | undefined, sort: string | undefined): "ascending" | "descending" | undefined {
  if (!sortKey || !sort || sort.replace("-", "") !== sortKey) return undefined;
  return sort.startsWith("-") ? "descending" : "ascending";
}
