"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { BrandMark } from "@/components/product/BrandMark";
import { Link } from "@/i18n/navigation";
import type { BrandSummary } from "@/lib/api/types";
import { links } from "@/lib/links";
import { cn } from "@/lib/utils";

/**
 * "Shop by brand" (owner's home spec): a 72px circle per brand, opening the brand page: its logo with
 * the name under it, or without a logo the whole name inside the circle (and not again under it). Phones: a row swiped sideways. Desktop: 8 a row; with
 * more, the same row scrolls and two arrows move it a page (8 brands) at a time; an arrow with
 * nothing past it is hidden.
 */
export function BrandRow({ brands }: { brands: BrandSummary[] }) {
  const t = useTranslations("Home");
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
        className="-mx-4 flex snap-x gap-4 overflow-x-auto overscroll-x-contain scroll-px-4 px-4 [scrollbar-width:none] lg:mx-0 lg:snap-mandatory lg:gap-0 lg:scroll-px-0 lg:px-0 [&::-webkit-scrollbar]:hidden"
      >
        {brands.map((brand) => (
          <li key={brand.id} className="shrink-0 snap-start lg:w-1/8">
            <Link
              href={links.brand(brand.slug)}
              className="group mx-auto flex w-20 flex-col items-center gap-2 rounded-card py-1 focus-visible:outline-2 focus-visible:outline-primary"
            >
              <BrandMark
                brand={brand}
                sizes="72px"
                className="size-18 transition-colors group-hover:border-primary"
                fallback="name"
              />
              {brand.logo ? (
                <span className="line-clamp-2 text-center text-[0.6875rem] leading-tight font-medium">{brand.name}</span>
              ) : null}
            </Link>
          </li>
        ))}
      </ul>
      <div className="pointer-events-none absolute -inset-x-5 top-9 flex -translate-y-1/2 justify-between max-lg:hidden">
        <Arrow label={t("previous")} hidden={edges.start} onClick={() => page(false)}>
          <ChevronRight className="size-5 ltr:hidden" aria-hidden />
          <ChevronLeft className="size-5 rtl:hidden" aria-hidden />
        </Arrow>
        <Arrow label={t("next")} hidden={edges.end} onClick={() => page(true)}>
          <ChevronLeft className="size-5 ltr:hidden" aria-hidden />
          <ChevronRight className="size-5 rtl:hidden" aria-hidden />
        </Arrow>
      </div>
    </div>
  );
}

function Arrow({ label, hidden, onClick, children }: { label: string; hidden: boolean; onClick: () => void; children: React.ReactNode }) {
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
