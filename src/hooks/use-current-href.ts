"use client";

import { useSearchParams } from "next/navigation";
import { usePathname } from "@/i18n/navigation";

/**
 * This page's address without the language, with its search, filters and chosen combination (their
 * ids are the same in both languages). Reads the URL: render it inside <Suspense>.
 */
export function useCurrentHref(): string {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  return search ? `${pathname}?${search}` : pathname;
}
