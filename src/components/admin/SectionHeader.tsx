"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import type { LucideIcon } from "lucide-react";
import { navItemFor } from "@/features/admin/nav";

/**
 * The top of every admin page (owner's system, 2026-12-14): a card in the open section's tint (14px
 * corners, no border), the page icon white on a 40px square of the section's colour, the section's
 * name above the title, the count beside it, a short description, and the page's primary action at
 * the end (left in RTL). `back` (a BackLink) sits above the card, outside it. All colours come from
 * data-section (admin.css), so a page never names its colour.
 */
export function SectionHeader({
  icon: Icon,
  title,
  count,
  description,
  meta,
  actions,
  back,
}: {
  icon?: LucideIcon;
  title: ReactNode;
  /** "12 كوبون": in the section's text colour, beside the title. */
  count?: ReactNode;
  description?: ReactNode;
  /** Other small things beside the title: status badges. */
  meta?: ReactNode;
  /** The page's actions; the first is its one primary button. */
  actions?: ReactNode;
  back?: ReactNode;
}) {
  const t = useTranslations();
  const item = navItemFor(usePathname());
  // The sidebar group's name ("التسويق"); the home page's own name; nothing for a page outside them.
  const section = item ? (item.group === "main" ? t(`Nav.${item.key}`) : t(`NavGroup.${item.group}`)) : undefined;

  return (
    <header className="space-y-3">
      {back}
      <div className="flex flex-wrap items-center gap-x-3.5 gap-y-3 rounded-[14px] bg-sec-tint px-3.5 py-3">
        {Icon ? (
          <span className="flex size-10 shrink-0 items-center justify-center rounded-[11px] bg-sec-solid text-white">
            <Icon className="size-5" aria-hidden />
          </span>
        ) : null}
        <div className="min-w-0 flex-1">
          {section ? <p className="text-[0.6875rem]/4 font-semibold text-sec-text">{section}</p> : null}
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <h1 className="min-w-0 text-[1.375rem]/[1.35] font-bold break-words text-sec-title">{title}</h1>
            {count !== undefined ? <span className="text-[0.8125rem] text-sec-text tabular-nums">{count}</span> : null}
            {meta}
          </div>
          {description ? <p className="mt-0.5 text-[0.8125rem] text-sec-text">{description}</p> : null}
        </div>
        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
    </header>
  );
}
