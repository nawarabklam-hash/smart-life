"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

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
      <div className={cn("pointer-events-none absolute -inset-x-5 flex -translate-y-1/2 justify-between max-lg:hidden", arrowsClassName)}>
        <Arrow label={previousLabel} hidden={edges.start} onClick={() => page(false)}>
          <ChevronRight className="size-5 ltr:hidden" aria-hidden />
          <ChevronLeft className="size-5 rtl:hidden" aria-hidden />
        </Arrow>
        <Arrow label={nextLabel} hidden={edges.end} onClick={() => page(true)}>
          <ChevronLeft className="size-5 ltr:hidden" aria-hidden />
          <ChevronRight className="size-5 rtl:hidden" aria-hidden />
        </Arrow>
      </div>
    </div>
  );
}

function Arrow({ label, hidden, onClick, children }: { label: string; hidden: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      tabIndex={hidden ? -1 : undefined}
      className={cn(
        "pointer-events-auto grid size-9 place-items-center rounded-full border border-border bg-surface text-fg shadow-header hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-primary dark:bg-surface-card dark:shadow-header-dark",
        hidden && "invisible",
      )}
    >
      {children}
    </button>
  );
}
