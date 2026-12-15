"use client";

import { useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

/** `tone: "warning"`: the count pill is amber, for a tab that waits for the admin (pending traders). */
/** `dot`: a small amber dot after the label, for a tab with something to look at (settings). */
export type TabItem = { key: string; label: string; href: string; count?: number; tone?: "warning"; dot?: boolean; dotLabel?: string };

/**
 * Link tabs over a list (owner's design): the chosen tab's underline slides between tabs (200ms,
 * none with reduced motion). Each tab is a plain link, so the choice lives in the URL. The row
 * scrolls sideways on phones.
 */
export function Tabs({ items, active, label }: { items: TabItem[]; active: string; label: string }) {
  const list = useRef<HTMLUListElement>(null);
  const [bar, setBar] = useState<{ left: number; width: number } | undefined>();

  useLayoutEffect(() => {
    const measure = () => {
      const tab = list.current?.querySelector<HTMLElement>('[aria-current="page"]');
      if (tab && list.current) setBar({ left: tab.offsetLeft, width: tab.offsetWidth });
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [active, items.length]);

  return (
    <nav aria-label={label} className="-mx-4 overflow-x-auto px-4 md:-mx-6 md:px-6">
      <ul ref={list} className="relative flex min-w-max gap-1 border-b border-line">
        {items.map((item) => {
          const current = item.key === active;
          return (
            <li key={item.key}>
              <Link
                href={item.href}
                aria-current={current ? "page" : undefined}
                className={cn(
                  "flex h-11 items-center gap-1.5 px-3 text-sm font-medium whitespace-nowrap transition-colors duration-200",
                  current ? "font-semibold text-sec-text" : "text-chip-ink hover:text-foreground",
                )}
              >
                {item.label}
                {item.dot ? (
                  <span className="size-2 shrink-0 rounded-full bg-amber" role="img" aria-label={item.dotLabel} />
                ) : null}
                {item.count ? (
                  <span
                    className={cn(
                      "min-w-6 rounded-full px-2 text-center text-xs/5 font-semibold tabular-nums",
                      // A count with a meaning ("waiting") stays amber, chosen or not (owner's system).
                      item.tone === "warning" ? "bg-warning-soft text-warning" : current ? "bg-sec-tint text-sec-text" : "bg-tab-count text-chip-ink",
                    )}
                  >
                    {item.count}
                  </span>
                ) : null}
              </Link>
            </li>
          );
        })}
        {bar ? (
          <span
            aria-hidden
            className="absolute -bottom-px h-0.5 rounded-full bg-sec-solid transition-[left,width] duration-200 ease-out motion-reduce:transition-none"
            // Measured layout, not a colour: the only way to slide the line to the chosen tab without a library.
            style={{ left: bar.left, width: bar.width }}
          />
        ) : null}
      </ul>
    </nav>
  );
}
