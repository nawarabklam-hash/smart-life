"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useEffect } from "react";
import { isBrowsePath, rememberBrowse } from "@/hooks/use-last-browse";
import { usePathname } from "@/i18n/navigation";

/**
 * Notes each category or product page the visitor opens, with its filters (use-last-browse.ts).
 * Renders nothing. Reading the URL waits inside <Suspense> (Cache Components).
 */
export function RememberBrowse() {
  return (
    <Suspense fallback={null}>
      <Recorder />
    </Suspense>
  );
}

function Recorder() {
  const pathname = usePathname();
  const query = useSearchParams().toString();
  useEffect(() => {
    if (isBrowsePath(pathname)) rememberBrowse(query ? `${pathname}?${query}` : pathname);
  }, [pathname, query]);
  return null;
}
