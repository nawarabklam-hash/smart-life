"use client";

import { useEffect, useState } from "react";

/**
 * `hidden`: true while the page scrolls down (past `offset` pixels), false as soon as it scrolls up.
 * `scrolled`: true once the page is off the top (the desktop header's shadow).
 * Used by the store header (owner's store-shell spec).
 */
export function useScrollHidden(offset = 80): { hidden: boolean; scrolled: boolean } {
  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    let last = window.scrollY;
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const y = window.scrollY;
        setScrolled(y > 0);
        if (y <= 0) {
          setHidden(false);
          last = 0;
          return;
        }
        const delta = y - last;
        if (Math.abs(delta) < 6) return;
        setHidden(delta > 0 && y > offset);
        last = y;
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
    };
  }, [offset]);

  return { hidden, scrolled };
}
