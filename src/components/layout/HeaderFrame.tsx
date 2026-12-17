"use client";

import type { ReactNode } from "react";
import { useScrollHidden } from "@/hooks/use-scroll-hidden";

/**
 * The sticky store header. Scrolling down slides the logo row away on phones and hides the
 * category row everywhere; scrolling up brings them back (owner's store-shell spec). It only
 * moves with `transform`, so its space stays reserved and the page never jumps.
 * `data-scrolled` lets the desktop rows show their shadow once the page leaves the top.
 */
export function HeaderFrame({ children }: { children: ReactNode }) {
  const { hidden, scrolled } = useScrollHidden();
  return (
    <header
      data-hidden={hidden}
      data-scrolled={scrolled}
      className="group sticky top-0 z-40 transition-transform duration-200 ease-out motion-reduce:transition-none max-lg:data-[hidden=true]:-translate-y-14"
    >
      {children}
    </header>
  );
}
