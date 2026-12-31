"use client";

import { useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState } from "react";
import { card } from "@/components/ui/card-styles";
import { cn } from "@/lib/utils";

/** Taller than this, the description is cut with a fade and a "Read more" button (owner's product spec). */
const COLLAPSED_PX = 400;

/**
 * "Description and specifications": the server's HTML as is. The backend sanitizes it before it is
 * saved (HTML Purifier, contract: "HTML منقّى"), like the static pages, so it is not cleaned twice
 * here. Each table is wrapped in a box that scrolls sideways when it is wider than the screen.
 * The full text is in the page for search engines; only its height is cut on screen.
 */
export function ProductDescription({ html }: { html: string }) {
  const t = useTranslations("Product");
  const id = useId();
  const contentRef = useRef<HTMLDivElement>(null);
  const [long, setLong] = useState(false);
  const [open, setOpen] = useState(false);

  // Long or not is known after layout (pictures and tables load and resize), so it is measured.
  useEffect(() => {
    const content = contentRef.current;
    if (!content) return;
    const measure = () => setLong(content.scrollHeight > COLLAPSED_PX + 40);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(content);
    return () => observer.disconnect();
  }, []);

  const cut = long && !open;

  return (
    <section aria-labelledby={`${id}-title`} className="mx-auto mt-4 w-full max-w-7xl px-4 lg:mt-8 lg:px-6">
      <div className={cn(card, "p-4 lg:p-7")}>
      <h2 id={`${id}-title`} className="text-lg font-bold lg:text-2xl">
        {t("description")}
      </h2>
      <div className={cn("relative mt-4", cut && "max-h-100 overflow-hidden")}>
        <div ref={contentRef} id={`${id}-content`} className="rich-text max-w-190" dangerouslySetInnerHTML={{ __html: wrapTables(html) }} />
        {cut ? <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-linear-to-t from-surface" aria-hidden /> : null}
      </div>
      {long ? (
        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          aria-controls={`${id}-content`}
          className="mt-3 min-h-11 rounded-full px-1 text-sm font-bold text-primary hover:text-primary-hover focus-visible:outline-2 focus-visible:outline-primary"
        >
          {open ? t("readLess") : t("readMore")}
        </button>
      ) : null}
      </div>
    </section>
  );
}

/** Puts every table in a `.table-scroll` box (styled in globals.css, `.rich-text`). */
function wrapTables(html: string): string {
  return html.replace(/<table\b/gi, '<div class="table-scroll"><table').replace(/<\/table>/gi, "</table></div>");
}
