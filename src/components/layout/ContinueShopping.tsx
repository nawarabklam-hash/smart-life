"use client";

import { BackLink } from "@/components/ui/BackLink";
import { useLastBrowse } from "@/hooks/use-last-browse";
import { links } from "@/lib/links";

/**
 * Desktop "Continue shopping" (owner, 2026-12-22): back to the last category or product page this
 * tab visited, else the home page. Used by the cart and "My orders".
 */
export function ContinueShopping({ label, className }: { label: string; className?: string }) {
  return (
    <BackLink href={useLastBrowse() ?? links.home()} className={className}>
      {label}
    </BackLink>
  );
}
