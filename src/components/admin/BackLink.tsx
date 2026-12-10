"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ArrowRight } from "lucide-react";

/**
 * The last URL (path + query) seen for each panel page in this tab, e.g.
 * "/admin/orders" -> "/admin/orders?status=delivered&page=3". It lives in memory: a reload or a
 * new tab starts empty, and the back link then opens the list without filters.
 */
const lastUrl = new Map<string, string>();

/** Remembers every panel URL. Mounted once in the panel layout, inside <Suspense>. */
export function NavigationTracker() {
  const pathname = usePathname();
  const query = useSearchParams().toString();

  useEffect(() => {
    lastUrl.set(pathname, query ? `${pathname}?${query}` : pathname);
  }, [pathname, query]);

  return null;
}

/**
 * "Back to all X": opens the list with the filters and page it last had in this tab.
 * It is a real link to the bare list, so it works before the page's JS loads and in a new tab.
 */
export function BackLink({ list, label }: { list: string; label: string }) {
  const router = useRouter();

  return (
    <Link
      href={list}
      onClick={(event) => {
        const target = lastUrl.get(list);
        if (!target || target === list || event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
        event.preventDefault();
        router.push(target);
      }}
      className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
    >
      <ArrowRight className="size-4" aria-hidden />
      {label}
    </Link>
  );
}
