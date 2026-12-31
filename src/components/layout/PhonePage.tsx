"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";

/**
 * Marks the page on screen, for the shell's CSS (globals.css): a page with a custom phone header
 * replaces the store's; the home keeps it, without the category pills. React Activity keeps old pages in the DOM but disconnects
 * their layout effects. Remove the marker while hidden so only the current page can replace the
 * store bars. The server renders it too, before hydration.
 */
export function PhonePage({ page, children, className, role }: {
  page: "home" | "cart" | "checkout" | "product" | "categories" | "orders";
  children: ReactNode;
  className?: string;
  role?: "status";
}) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return;
    node.dataset.page = page;
    return () => {
      delete node.dataset.page;
    };
  }, [page]);

  return <div ref={ref} data-page={page} className={className} role={role}>{children}</div>;
}
