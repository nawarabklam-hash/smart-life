"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { sectionFor } from "../nav";

/**
 * Gives the page its section's colour (owner's system): data-section from the URL, read by the
 * header, the primary button, links, focus rings and checked controls (admin.css, "One colour per
 * section"). A new page takes its colour from its path, with nothing to set.
 * The same value goes on <html> too, so the top bar and the dialogs and menus (rendered outside
 * this element, at the end of <body>) use the open section's colour as well.
 */
export function SectionScope({ className, children }: { className?: string; children: ReactNode }) {
  const section = sectionFor(usePathname());

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.section = section;
    return () => {
      delete root.dataset.section;
    };
  }, [section]);

  return (
    <div data-section={section} className={className}>
      {children}
    </div>
  );
}
