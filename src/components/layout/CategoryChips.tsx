"use client";

import { Ellipsis, LayoutGrid } from "lucide-react";
import { useTranslations } from "next-intl";
import { Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import { Menu, MenuLinkItem } from "@/components/ui/Menu";
import { Link, usePathname } from "@/i18n/navigation";
import { links } from "@/lib/links";
import { cn } from "@/lib/utils";

/** Space between two items (gap-2), in px. */
const GAP = 8;
const DESKTOP = "(min-width: 64rem)";

/** A main category; its icon comes drawn from the server, so the full list of icons never reaches the browser. */
export type CategoryChip = { id: number; slug: string; name: string; icon: ReactNode };

/**
 * The store's one row of categories, in the header of every page (owner, 2026-12-31): "All categories",
 * then each main category in the server's order, its icon with the name under it and nothing behind.
 * Phone: every category, scrolling sideways.
 * Desktop (owner, 2026-12-22): one line, never two. As many as fit the line's real width,
 * then "More" at the line's end holding only the ones that did not fit; when all fit there is no
 * "More". The widths come from a hidden copy of every item (the browser's own text measure), again
 * whenever the line changes size. Before that first measure, every item shows and the line clips.
 * The current one is bold and blue, with a line under it. Reading the URL waits inside <Suspense>
 * (Cache Components): until then none is marked.
 */
export function CategoryChips({ categories }: { categories: ReadonlyArray<CategoryChip> }) {
  return (
    <Suspense fallback={<ChipList categories={categories} pathname={null} />}>
      <CurrentChips categories={categories} />
    </Suspense>
  );
}

function CurrentChips({ categories }: { categories: ReadonlyArray<CategoryChip> }) {
  return <ChipList categories={categories} pathname={usePathname()} />;
}

function ChipList({ categories, pathname }: { categories: ReadonlyArray<CategoryChip>; pathname: string | null }) {
  const t = useTranslations("Shell");
  const items = [
    { key: "all", href: links.categories(), name: t("allCategories"), icon: <LayoutGrid className="size-7 shrink-0 text-primary-on-soft lg:size-8" strokeWidth={1.5} aria-hidden /> },
    ...categories.map((category) => ({
      key: String(category.id),
      href: links.category(category.slug),
      name: category.name,
      icon: category.icon,
    })),
  ];
  const fitting = useFittingCount(items.length);
  const { lineRef, measureRef } = fitting;
  const fade = useEndFade(lineRef);
  // null: not measured yet, or a phone. Then every item shows.
  const shown = fitting.count ?? items.length;
  const rest = items.slice(shown);
  const isActive = (href: string) => pathname === href || Boolean(pathname?.startsWith(`${href}/`));

  return (
    <nav aria-label={t("categoriesNav")} className="relative">
      {/* The side space sits on the first and last item, not on the scrolling list: Safari drops a
          scroll container's end padding, and the last one would touch the edge. */}
      {/* Phone (owner, 2026-12-22): the line fades out at its end while more wait there. */}
      <ul
        ref={lineRef}
        data-fade={fade}
        className="flex gap-2 overflow-x-auto overscroll-x-contain py-2 [scrollbar-width:none] lg:overflow-hidden [&::-webkit-scrollbar]:hidden max-lg:data-[fade=true]:ltr:[mask-image:linear-gradient(to_left,transparent,black_3rem)] max-lg:data-[fade=true]:rtl:[mask-image:linear-gradient(to_right,transparent,black_3rem)]"
      >
        {items.map(({ key, href, name, icon }, index) => (
          <li key={key} className={cn("shrink-0 last:pe-4 lg:last:pe-0", index === 0 && "ps-4 lg:ps-0", index >= shown && "lg:hidden")}>
            <Link href={href} aria-current={isActive(href) ? "page" : undefined} className={entry(isActive(href))}>
              {icon}
              {name}
            </Link>
          </li>
        ))}
        {rest.length > 0 ? (
          <li className="shrink-0 max-lg:hidden">
            <Menu
              trigger={
                <>
                  <Ellipsis className="size-8 text-primary-on-soft" strokeWidth={1.5} aria-hidden />
                  {t("more")}
                </>
              }
              triggerClassName={entry(rest.some(({ href }) => isActive(href)))}
              popupClassName="w-55 min-w-0 max-h-100 overflow-y-auto rounded-media p-1.5 shadow-header dark:bg-surface-card dark:shadow-header-dark"
            >
              {rest.map(({ key, href, name, icon }) => (
                <MenuLinkItem
                  key={key}
                  href={href}
                  className="min-h-12 gap-3 rounded-lg px-3.5 font-medium data-highlighted:bg-surface-muted dark:data-highlighted:bg-border"
                >
                  {icon}
                  {name}
                </MenuLinkItem>
              ))}
            </Menu>
          </li>
        ) : null}
      </ul>
      {/* Every item and "More", out of sight and out of reach, only to read their widths. */}
      <div aria-hidden inert className="invisible absolute inset-x-0 top-0 h-0 overflow-hidden max-lg:hidden">
        <div ref={measureRef} className="flex w-max gap-2">
          {[...items.map(({ name }) => name), t("more")].map((name) => (
            <span key={name} className={entry(true)}>
              {name}
            </span>
          ))}
        </div>
      </div>
    </nav>
  );
}

/**
 * How many items fit the desktop line: all of them if they fit, otherwise the most that fit next to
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
 * Whether the line has more past its end (phones scroll it sideways): true until it is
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

/** One item: the icon, the name under it. The hidden copy is measured bold, the widest it gets. */
function entry(active: boolean) {
  return cn(
    "relative inline-flex min-w-16 flex-col items-center gap-1 whitespace-nowrap rounded-lg px-1.5 py-1 text-xs/4.5 transition-colors hover:text-primary-on-soft focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary lg:min-w-20 lg:px-2 lg:text-sm/5 [&_svg]:transition-transform [&_svg]:duration-200 [&_svg]:ease-out hover:[&_svg]:-translate-y-0.5 hover:[&_svg]:scale-110 motion-reduce:[&_svg]:transform-none",
    active
      ? "font-bold text-primary-on-soft after:absolute after:inset-x-3 after:-bottom-1 after:h-0.5 after:rounded-full after:bg-primary"
      : "font-medium text-fg",
  );
}
