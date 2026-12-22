"use client";

import { ChevronDown } from "lucide-react";
import { useTranslations } from "next-intl";
import { Suspense, useEffect, useRef, useState } from "react";
import { Menu, MenuLinkItem } from "@/components/ui/Menu";
import { Link, usePathname } from "@/i18n/navigation";
import type { CategoryNode } from "@/lib/api/types";
import { links } from "@/lib/links";
import { cn } from "@/lib/utils";

/** Space between two pills (gap-2), in px. */
const GAP = 8;
const DESKTOP = "(min-width: 64rem)";

/**
 * The main categories as pill links, in the server's order (owner's store-shell spec).
 * Phone: every category, scrolling sideways.
 * Desktop (owner, 2026-12-22): one line, never two. As many pills as fit the line's real width,
 * then "More ▾" at the line's end holding only the ones that did not fit; when all fit there is no
 * "More". The widths come from a hidden copy of every pill (the browser's own text measure), again
 * whenever the line changes size. Before that first measure, every pill shows and the line clips.
 * The current one is filled with `primary`. Reading the URL waits inside <Suspense> (Cache
 * Components): until then the pills show with none selected.
 */
export function CategoryChips({ categories }: { categories: ReadonlyArray<CategoryNode> }) {
  return (
    <Suspense fallback={<ChipList categories={categories} pathname={null} />}>
      <CurrentChips categories={categories} />
    </Suspense>
  );
}

function CurrentChips({ categories }: { categories: ReadonlyArray<CategoryNode> }) {
  return <ChipList categories={categories} pathname={usePathname()} />;
}

function ChipList({ categories, pathname }: { categories: ReadonlyArray<CategoryNode>; pathname: string | null }) {
  const t = useTranslations("Shell");
  const fitting = useFittingCount(categories.length);
  const { lineRef, measureRef } = fitting;
  const fade = useEndFade(lineRef);
  // null: not measured yet, or a phone. Then every pill shows.
  const shown = fitting.count ?? categories.length;
  const rest = categories.slice(shown);
  const isActive = (slug: string) => {
    const href = links.category(slug);
    return pathname === href || Boolean(pathname?.startsWith(`${href}/`));
  };

  return (
    <nav aria-label={t("categoriesNav")} className="relative">
      {/* The side space sits on the first and last pill, not on the scrolling list: Safari drops a
          scroll container's end padding, and the last pill would touch the edge. */}
      {/* Phone (owner, 2026-12-22): the line fades out at its end while more pills wait there. */}
      <ul
        ref={lineRef}
        data-fade={fade}
        className="flex gap-2 overflow-x-auto overscroll-x-contain py-2 [scrollbar-width:none] lg:overflow-hidden [&::-webkit-scrollbar]:hidden max-lg:data-[fade=true]:ltr:[mask-image:linear-gradient(to_left,transparent,black_3rem)] max-lg:data-[fade=true]:rtl:[mask-image:linear-gradient(to_right,transparent,black_3rem)]"
      >
        {categories.map((category, index) => (
          <li key={category.id} className={cn("shrink-0 last:pe-4 lg:last:pe-0", index === 0 && "ps-4 lg:ps-0", index >= shown && "lg:hidden")}>
            <Link href={links.category(category.slug)} aria-current={isActive(category.slug) ? "page" : undefined} className={chip(isActive(category.slug))}>
              {category.name}
            </Link>
          </li>
        ))}
        {rest.length > 0 ? (
          <li className="shrink-0 max-lg:hidden">
            <Menu
              trigger={
                <>
                  {t("more")}
                  <ChevronDown className="size-4 transition-transform [[data-popup-open]_&]:rotate-180 motion-reduce:transition-none" aria-hidden />
                </>
              }
              triggerClassName={chip(rest.some((category) => isActive(category.slug)))}
              popupClassName="w-55 min-w-0 max-h-100 overflow-y-auto rounded-media p-1.5 shadow-header dark:bg-surface-card dark:shadow-header-dark"
            >
              {rest.map((category) => (
                <MenuLinkItem
                  key={category.id}
                  href={links.category(category.slug)}
                  className="min-h-10 rounded-lg px-3.5 font-medium data-highlighted:bg-surface-muted dark:data-highlighted:bg-border"
                >
                  {category.name}
                </MenuLinkItem>
              ))}
            </Menu>
          </li>
        ) : null}
      </ul>
      {/* Every pill and "More", out of sight and out of reach, only to read their widths. */}
      <div aria-hidden inert className="invisible absolute inset-x-0 top-0 h-0 overflow-hidden max-lg:hidden">
        <div ref={measureRef} className="flex w-max gap-2">
          {categories.map((category) => (
            <span key={category.id} className={chip(true)}>
              {category.name}
            </span>
          ))}
          <span className={chip(false)}>
            {t("more")}
            <ChevronDown className="size-4" aria-hidden />
          </span>
        </div>
      </div>
    </nav>
  );
}

/**
 * How many pills fit the desktop line: all of them if they fit, otherwise the most that fit next to
 * "More". Re-measured when the line changes width (window resize, fonts loaded). Null on phones.
 */
function useFittingCount(total: number) {
  const lineRef = useRef<HTMLUListElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    const line = lineRef.current;
    const measure = measureRef.current;
    if (!line || !measure) return;
    const desktop = window.matchMedia(DESKTOP);

    const update = () => {
      if (!desktop.matches) return setCount(null);
      const widths = [...measure.children].map((child) => child.getBoundingClientRect().width);
      const more = widths.pop() ?? 0;
      const room = line.clientWidth;
      const all = widths.reduce((sum, width) => sum + width, 0) + GAP * Math.max(widths.length - 1, 0);
      if (all <= room) return setCount(total);
      let used = more;
      let fit = 0;
      while (fit < widths.length && used + GAP + widths[fit] <= room) {
        used += GAP + widths[fit];
        fit += 1;
      }
      setCount(fit);
    };

    const observer = new ResizeObserver(update);
    observer.observe(line);
    observer.observe(measure);
    desktop.addEventListener("change", update);
    return () => {
      observer.disconnect();
      desktop.removeEventListener("change", update);
    };
  }, [total]);

  return { lineRef, measureRef, count };
}

/**
 * Whether the line has more pills past its end (phones scroll it sideways): true until it is
 * scrolled to the end, false when everything fits. scrollLeft is negative in RTL, hence the abs.
 */
function useEndFade(lineRef: React.RefObject<HTMLUListElement | null>) {
  const [fade, setFade] = useState(false);
  useEffect(() => {
    const line = lineRef.current;
    if (!line) return;
    const update = () => setFade(Math.abs(line.scrollLeft) + line.clientWidth < line.scrollWidth - 2);
    const observer = new ResizeObserver(update);
    observer.observe(line);
    line.addEventListener("scroll", update, { passive: true });
    return () => {
      observer.disconnect();
      line.removeEventListener("scroll", update);
    };
  }, [lineRef]);
  return fade;
}

function chip(active: boolean) {
  return cn(
    "inline-flex min-h-9 items-center gap-1 whitespace-nowrap rounded-full px-4 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
    // Desktop light mode (owner, 2026-12-17): the current one bold, the others light blue under the mouse.
    active
      ? "bg-primary text-on-primary lg:font-bold dark:lg:font-medium"
      : "bg-surface-muted text-fg hover:bg-border lg:hover:bg-brand-soft dark:lg:hover:bg-border",
  );
}
