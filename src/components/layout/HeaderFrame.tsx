"use client";

import type { ReactNode } from "react";
import { useScrollHidden } from "@/hooks/use-scroll-hidden";

/**
 * The sticky store header. Scrolling down slides the logo row away on phones and hides the
 * category row everywhere; scrolling up brings them back (owner's store-shell spec). It only
 * moves with `transform`, so its space stays reserved and the page never jumps; the space a hidden row
 * leaves lets clicks through to the page under it.
 * `data-scrolled` lets the desktop rows show their shadow once the page leaves the top.
 * `data-shell="phone"`: on phones it steps aside where a page brings its own top bar (globals.css).
 */
export function HeaderFrame({ children }: { children: ReactNode }) {
  const { hidden, scrolled } = useScrollHidden();
  return (
    <header
      data-hidden={hidden}
      data-scrolled={scrolled}
      data-shell="phone"
      className="group pointer-events-none sticky top-0 z-40 *:pointer-events-auto transition-transform duration-200 ease-out motion-reduce:transition-none max-lg:data-[hidden=true]:-translate-y-14"
    >
      {children}
    </header>
  );
}
