"use client";

import { ArrowLeft, ArrowRight } from "lucide-react";
import type { ReactNode } from "react";
import { useStoreBack } from "@/hooks/use-store-back";
import { links } from "@/lib/links";

/**
 * Phones: a page's own top bar, Back (its arrow follows the direction) and the title, where the
 * store's header steps aside (the cart, the checkout: globals.css, data-page). Back returns to the
 * previous page, or to `fallback` when the page was opened directly.
 * `children`: a second line under them (the categories page's search).
 */
export function PageTopBar({ title, backLabel, fallback = links.home(), children }: { title: string; backLabel: string; fallback?: string; children?: ReactNode }) {
  const back = useStoreBack(fallback);
  return (
    <div data-top-bar className="sticky top-0 z-40 border-b border-border bg-surface lg:hidden">
      <div className="flex h-14 items-center gap-1 px-2">
        <button
          type="button"
          onClick={back}
          aria-label={backLabel}
          className="grid size-11 place-items-center rounded-full hover:bg-surface-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
        >
          <ArrowRight className="size-6 ltr:hidden" aria-hidden />
          <ArrowLeft className="size-6 rtl:hidden" aria-hidden />
        </button>
        <p className="text-base font-bold" aria-hidden>
          {title}
        </p>
      </div>
      {children}
    </div>
  );
}
