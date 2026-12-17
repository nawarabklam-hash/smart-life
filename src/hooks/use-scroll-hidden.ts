"use client";

import { useEffect, useState } from "react";

/**
 * True while the page scrolls down (past `offset` pixels), false as soon as it scrolls up.
 * Used to slide parts of the store header away and bring them back (owner's store-shell spec).
 */
export function useScrollHidden(offset = 80): boolean {
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    let last = window.scrollY;
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const y = window.scrollY;
        const delta = y - last;
        if (Math.abs(delta) < 6) return;
        setHidden(delta > 0 && y > offset);
        last = y;
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
    };
  }, [offset]);

  return hidden;
}
