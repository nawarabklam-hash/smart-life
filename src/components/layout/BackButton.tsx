"use client";

import { ArrowLeft, ArrowRight } from "lucide-react";
import { useStoreBack } from "@/hooks/use-store-back";
import { links } from "@/lib/links";

/**
 * "Back" above a page's title, on every width (the search page, owner 2026-12-28): to the page the
 * visitor was on before this one, or to `fallback` when it was opened directly. A list page with a
 * place in the catalog has a breadcrumb trail instead.
 */
export function BackButton({ label, fallback = links.home() }: { label: string; fallback?: string }) {
  const back = useStoreBack(fallback);
  return (
    <button
      type="button"
      onClick={back}
      className="-my-2 inline-flex min-h-11 items-center gap-1.5 rounded-sm pe-3 text-sm font-medium text-primary hover:text-primary-hover hover:underline focus-visible:outline-2 focus-visible:outline-primary"
    >
      <ArrowRight className="size-4 ltr:hidden" aria-hidden />
      <ArrowLeft className="size-4 rtl:hidden" aria-hidden />
      {label}
    </button>
  );
}
