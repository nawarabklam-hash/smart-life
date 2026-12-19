"use client";

import { ArrowUpDown, Check, ChevronDown } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Menu, MenuLinkItem } from "@/components/ui/Menu";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { toolbarButton } from "./toolbar-styles";

export type SortOption = { key: string; label: string; href: string; active: boolean };

/**
 * The sort (owner's category spec). Each choice is a link (the sort lives in the address), back on
 * the first page with the filters kept. Phones: a toolbar button naming the current sort, opening a
 * list from the bottom. Desktop: a dropdown on the title's line.
 */
export function SortControl({ variant, options }: { variant: "sheet" | "menu"; options: SortOption[] }) {
  const t = useTranslations("Listing");
  const [open, setOpen] = useState(false);
  const current = options.find((option) => option.active) ?? options[0];

  if (variant === "menu") {
    return (
      <Menu
        triggerClassName="inline-flex h-10 items-center gap-2 rounded-full border border-control-border bg-surface ps-4 pe-3 text-sm hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        trigger={
          <>
            <span className="text-fg-muted">{t("sortBy")}</span>
            <span className="font-semibold">{current.label}</span>
            <ChevronDown className="size-4 text-fg-muted" aria-hidden />
          </>
        }
      >
        {options.map((option) => (
          <MenuLinkItem key={option.key} href={option.href} className={cn(option.active && "text-primary")}>
            <span className="flex-1">{option.label}</span>
            {option.active ? <Check className="size-4" aria-hidden /> : null}
          </MenuLinkItem>
        ))}
      </Menu>
    );
  }

  return (
    <BottomSheet
      open={open}
      onOpenChange={setOpen}
      triggerClassName={toolbarButton}
      trigger={
        <>
          <ArrowUpDown className="size-4.5" aria-hidden />
          <span className="truncate">{current.label}</span>
        </>
      }
      triggerLabel={t("sortCurrent", { sort: current.label })}
      title={t("sort")}
      closeLabel={t("close")}
    >
      <ul className="-mx-2">
        {options.map((option) => (
          <li key={option.key}>
            <Link
              href={option.href}
              onClick={() => setOpen(false)}
              aria-current={option.active ? "true" : undefined}
              className={cn(
                "flex min-h-12 items-center gap-3 rounded-xl px-3 text-base hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-primary",
                option.active && "font-bold text-primary",
              )}
            >
              <span className="flex-1">{option.label}</span>
              {option.active ? <Check className="size-5" aria-hidden /> : null}
            </Link>
          </li>
        ))}
      </ul>
    </BottomSheet>
  );
}
