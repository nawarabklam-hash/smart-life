"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { RowArrow } from "./RowArrow";

/**
 * A list on one row that scrolls sideways with snap points: swiped on phones, and moved a page at a
 * time by two arrows on desktop; an arrow with nothing past it is hidden. The children are `<li>`s
 * with `shrink-0 snap-start`. `arrowsClassName` places the arrows' line (their middle) in the row.
 */
export function ScrollRow({
  previousLabel,
  nextLabel,
  className,
  arrowsClassName,
  children,
}: {
  previousLabel: string;
  nextLabel: string;
  className?: string;
  arrowsClassName: string;
  children: ReactNode;
}) {
  const rowRef = useRef<HTMLUListElement>(null);
  const [edges, setEdges] = useState({ start: true, end: true });

  useEffect(() => {
    const row = rowRef.current;
    if (!row) return;
    // scrollLeft is negative in RTL, hence the abs.
    const update = () => {
      const scrolled = Math.abs(row.scrollLeft);
      setEdges({ start: scrolled < 2, end: scrolled + row.clientWidth >= row.scrollWidth - 2 });
    };
    const observer = new ResizeObserver(update);
    observer.observe(row);
    row.addEventListener("scroll", update, { passive: true });
    return () => {
      observer.disconnect();
      row.removeEventListener("scroll", update);
    };
  }, []);

  // A page forward or back; "forward" is toward the inline end in either direction.
  const page = (forward: boolean) => {
    const row = rowRef.current;
    if (!row) return;
    const rtl = getComputedStyle(row).direction === "rtl";
    row.scrollBy({ left: (forward !== rtl ? 1 : -1) * row.clientWidth, behavior: "smooth" });
  };

  return (
    <div className="relative">
      <ul
        ref={rowRef}
        className={cn(
          "-mx-4 flex snap-x overflow-x-auto overscroll-x-contain scroll-px-4 px-4 [scrollbar-width:none] lg:mx-0 lg:snap-mandatory lg:scroll-px-0 lg:px-0 [&::-webkit-scrollbar]:hidden",
          className,
        )}
      >
        {children}
      </ul>
      <div className={cn("pointer-events-none absolute -inset-x-5.5 flex -translate-y-1/2 justify-between max-lg:hidden", arrowsClassName)}>
        <RowArrow to="previous" label={previousLabel} hidden={edges.start} onClick={() => page(false)} />
        <RowArrow to="next" label={nextLabel} hidden={edges.end} onClick={() => page(true)} />
      </div>
    </div>
  );
}
