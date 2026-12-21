"use client";

import { ArrowLeft, ArrowRight } from "lucide-react";
import { useRouter } from "@/i18n/navigation";
import { links } from "@/lib/links";

/**
 * Phones: a page's own top bar, Back (its arrow follows the direction) and the title, where the
 * store's header steps aside (the cart, the checkout: globals.css, data-page). Back returns to the
 * previous page, or to `fallback` when the page was opened directly.
 */
export function PageTopBar({ title, backLabel, fallback = links.home() }: { title: string; backLabel: string; fallback?: string }) {
  const router = useRouter();
  const back = () => {
    if (window.history.length > 1) router.back();
    else router.push(fallback);
  };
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
    </div>
  );
}
