"use client";

import { DayPicker, type DayPickerProps } from "react-day-picker";
import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

/*
 * The admin's calendar (owner's request: the browser's own date picker shows English and
 * mm/dd/yyyy). Arabic month and day names in the Levantine style (كانون الأول), Latin digits, right
 * to left, weeks starting on Saturday. Styled with the panel's tokens. Dates are plain days (Y-m-d).
 */

const monthYear = new Intl.DateTimeFormat("ar-SY-u-nu-latn", { month: "long", year: "numeric" });
const monthName = new Intl.DateTimeFormat("ar-SY-u-nu-latn", { month: "long" });
const weekday = new Intl.DateTimeFormat("ar-SY-u-nu-latn", { weekday: "narrow" });
const fullDay = new Intl.DateTimeFormat("ar-SY-u-nu-latn", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

/** "2026-12-13" ↔ a local Date at midnight (a day, not an instant). */
export function dayToDate(day: string | undefined): Date | undefined {
  if (!day || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return undefined;
  const [y, m, d] = day.split("-").map(Number);
  return new Date(y ?? 0, (m ?? 1) - 1, d ?? 1);
}

export function dateToDay(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/**
 * The month and the year are dropdowns (owner's request: pick a year directly), from January 2024 to
 * December of next year unless `startMonth` / `endMonth` say otherwise. The arrows still step one
 * month: in RTL the right one goes back, the left one forward.
 */
export function Calendar({ className, classNames, ...props }: DayPickerProps) {
  const nextYear = new Date().getFullYear() + 1;
  return (
    <DayPicker
      dir="rtl"
      weekStartsOn={6}
      showOutsideDays
      captionLayout="dropdown"
      startMonth={new Date(2024, 0)}
      endMonth={new Date(nextYear, 11)}
      formatters={{
        formatCaption: (date) => monthYear.format(date),
        formatWeekdayName: (date) => weekday.format(date),
        formatDay: (date) => String(date.getDate()),
        formatMonthDropdown: (date) => monthName.format(date),
        formatYearDropdown: (date) => String(date.getFullYear()),
      }}
      labels={{
        labelPrevious: () => "الشهر السابق",
        labelNext: () => "الشهر التالي",
        labelDayButton: (date, modifiers) => `${fullDay.format(date)}${modifiers.selected ? "، مختار" : ""}`,
        labelGrid: (date) => monthYear.format(date),
        labelMonthDropdown: () => "الشهر",
        labelYearDropdown: () => "السنة",
      }}
      className={cn("p-1", className)}
      classNames={{
        months: "relative",
        month: "grid gap-2",
        month_caption: "flex h-9 items-center justify-center",
        caption_label: "pointer-events-none flex h-8 items-center gap-1 rounded-lg px-2 text-sm font-semibold",
        dropdowns: "flex items-center gap-1",
        dropdown_root:
          "relative rounded-lg border border-line bg-background hover:border-foreground/25 has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
        dropdown: "absolute inset-0 w-full cursor-pointer opacity-0",
        nav: "absolute inset-x-0 top-0 flex h-9 items-center justify-between",
        button_previous:
          "flex size-9 items-center justify-center rounded-lg text-soft-foreground hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
        button_next:
          "flex size-9 items-center justify-center rounded-lg text-soft-foreground hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
        month_grid: "border-collapse",
        weekdays: "flex",
        weekday: "flex size-10 items-center justify-center text-[0.8125rem] font-medium text-soft-foreground",
        week: "flex",
        day: "size-10 p-0.5 text-center text-sm tabular-nums",
        day_button:
          "flex size-full items-center justify-center rounded-lg transition-colors duration-150 hover:bg-primary/10 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
        today: "font-bold text-primary",
        selected: "[&>button]:bg-primary [&>button]:text-primary-foreground [&>button]:hover:bg-primary-hover",
        range_start: "[&>button]:bg-primary [&>button]:text-primary-foreground",
        range_end: "[&>button]:bg-primary [&>button]:text-primary-foreground",
        range_middle: "bg-primary/10 [&>button]:bg-transparent [&>button]:text-brand-ink [&>button]:hover:bg-primary/15",
        outside: "text-muted-foreground",
        disabled: "text-muted-foreground opacity-50",
        hidden: "invisible",
        ...classNames,
      }}
      components={{
        // In RTL "previous" sits on the right and points right.
        Chevron: ({ orientation }) =>
          orientation === "left" ? (
            <ChevronRight className="size-4.5" aria-hidden />
          ) : orientation === "right" ? (
            <ChevronLeft className="size-4.5" aria-hidden />
          ) : (
            // The month and year dropdowns.
            <ChevronDown className="size-4 text-soft-foreground" aria-hidden />
          ),
      }}
      {...props}
    />
  );
}
