"use client";

import { useState, type ReactNode } from "react";
import { Check, ChevronDown } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/admin/ui/popover";
import { cn } from "@/lib/utils";

/*
 * Filter chips for the admin lists (orders, products): a rounded button per filter that opens its
 * choices in a popover. The list page keeps the values in the URL; these only show and pick them.
 */

/** A rounded filter button that opens its choices. Filled, with the value, when the filter is set. */
export function FilterChip({
  label,
  value,
  icon,
  wide = false,
  children,
}: {
  label: string;
  value?: string;
  icon?: ReactNode;
  /** Content that sizes itself (a calendar): no fixed width or height. */
  wide?: boolean;
  children: (close: () => void) => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        className={cn(
          "flex h-10 max-w-full items-center gap-1.5 rounded-full px-3.5 text-sm font-medium ring-1 transition-colors duration-200 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
          value ? "bg-brand-soft text-primary ring-primary/40" : "bg-background text-foreground ring-foreground/15 hover:bg-muted",
        )}
      >
        {icon}
        <span className="truncate">{value ? `${label}: ${value}` : label}</span>
        <ChevronDown className="size-4 shrink-0 opacity-70" aria-hidden />
      </PopoverTrigger>
      <PopoverContent align="start" className={wide ? "w-auto p-2" : "max-h-80 w-64 overflow-y-auto p-1.5"}>
        {children(() => setOpen(false))}
      </PopoverContent>
    </Popover>
  );
}

/** "Any" first, then the options; the chosen one is checked. */
export function Choices<T extends string | number>({
  current,
  options,
  any,
  onPick,
}: {
  current: T | undefined;
  options: { value: T; label: string }[];
  any: string;
  onPick: (value: T | undefined) => void;
}) {
  const item = "flex h-10 w-full items-center gap-2 rounded-md px-2.5 text-start text-sm hover:bg-muted focus-visible:bg-muted focus-visible:outline-none";
  return (
    <ul className="grid">
      {[{ value: undefined, label: any }, ...options].map((option) => {
        const chosen = option.value === current;
        return (
          <li key={String(option.value ?? "any")}>
            <button type="button" aria-pressed={chosen} onClick={() => onPick(option.value)} className={cn(item, chosen && "font-semibold text-primary")}>
              <Check className={cn("size-4 shrink-0", chosen ? "opacity-100" : "opacity-0")} aria-hidden />
              {option.label}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
