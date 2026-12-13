"use client";

import { useState } from "react";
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

/** The years the calendar offers: from 2024 to next year. */
const FIRST_YEAR = 2024;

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

const navButton =
  "flex size-9 items-center justify-center rounded-lg text-soft-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-40";

/**
 * Our own header over the days: the arrows step one month (in RTL the right one goes back), and the
 * month name opens a panel of the twelve months with the year and its arrows (owner's request: pick a
 * year directly, in the panel's own look, not the browser's list).
 */
export function Calendar({ className, classNames, defaultMonth, ...props }: DayPickerProps) {
  const lastYear = new Date().getFullYear() + 1;
  const [month, setMonth] = useState<Date>(() => {
    const start = defaultMonth ?? new Date();
    return new Date(start.getFullYear(), start.getMonth(), 1);
  });
  const [picking, setPicking] = useState(false);
  const [year, setYear] = useState(month.getFullYear());

  const step = (delta: number) => {
    const next = new Date(month.getFullYear(), month.getMonth() + delta, 1);
    if (next.getFullYear() < FIRST_YEAR || next.getFullYear() > lastYear) return;
    setMonth(next);
  };
  const first = month.getFullYear() === FIRST_YEAR && month.getMonth() === 0;
  const last = month.getFullYear() === lastYear && month.getMonth() === 11;
  const today = new Date();

  return (
    <div className={cn("w-[18.5rem] p-1", className)} dir="rtl">
      <div className="mb-2 flex items-center justify-between gap-1">
        {picking ? (
          <>
            <button type="button" className={navButton} aria-label="السنة السابقة" disabled={year <= FIRST_YEAR} onClick={() => setYear(year - 1)}>
              <ChevronRight className="size-4.5" aria-hidden />
            </button>
            <button
              type="button"
              aria-expanded
              onClick={() => setPicking(false)}
              className="flex h-9 items-center gap-1 rounded-lg px-3 text-sm font-bold tabular-nums transition-colors duration-150 hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              {year}
              <ChevronDown className="size-4 rotate-180 text-soft-foreground" aria-hidden />
            </button>
            <button type="button" className={navButton} aria-label="السنة التالية" disabled={year >= lastYear} onClick={() => setYear(year + 1)}>
              <ChevronLeft className="size-4.5" aria-hidden />
            </button>
          </>
        ) : (
          <>
            <button type="button" className={navButton} aria-label="الشهر السابق" disabled={first} onClick={() => step(-1)}>
              <ChevronRight className="size-4.5" aria-hidden />
            </button>
            <button
              type="button"
              aria-expanded={false}
              onClick={() => {
                setYear(month.getFullYear());
                setPicking(true);
              }}
              className="flex h-9 items-center gap-1 rounded-lg px-3 text-sm font-semibold transition-colors duration-150 hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              {monthYear.format(month)}
              <ChevronDown className="size-4 text-soft-foreground" aria-hidden />
            </button>
            <button type="button" className={navButton} aria-label="الشهر التالي" disabled={last} onClick={() => step(1)}>
              <ChevronLeft className="size-4.5" aria-hidden />
            </button>
          </>
        )}
      </div>

      {picking ? (
        // The twelve months of the chosen year, three a row; the shown month is filled.
        <div className="grid grid-cols-3 gap-1.5 pb-1">
          {Array.from({ length: 12 }, (_, index) => {
            const date = new Date(year, index, 1);
            const current = year === month.getFullYear() && index === month.getMonth();
            const thisMonth = year === today.getFullYear() && index === today.getMonth();
            return (
              <button
                key={index}
                type="button"
                aria-pressed={current}
                onClick={() => {
                  setMonth(date);
                  setPicking(false);
                }}
                className={cn(
                  "flex h-11 items-center justify-center rounded-lg text-sm transition-colors duration-150 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
                  current
                    ? "bg-primary font-semibold text-primary-foreground hover:bg-primary-hover"
                    : cn("hover:bg-primary/10", thisMonth ? "font-bold text-primary" : "text-foreground"),
                )}
              >
                {monthName.format(date)}
              </button>
            );
          })}
        </div>
      ) : (
        <DayPicker
          dir="rtl"
          weekStartsOn={6}
          showOutsideDays
          hideNavigation
          month={month}
          onMonthChange={setMonth}
          formatters={{
            formatDay: (date) => String(date.getDate()),
            formatWeekdayName: (date) => weekday.format(date),
          }}
          labels={{
            labelDayButton: (date, modifiers) => `${fullDay.format(date)}${modifiers.selected ? "، مختار" : ""}`,
            labelGrid: (date) => monthYear.format(date),
          }}
          classNames={{
            months: "relative",
            month: "grid",
            month_caption: "sr-only",
            month_grid: "w-full border-collapse",
            weekdays: "flex",
            weekday: "flex h-10 flex-1 items-center justify-center text-[0.8125rem] font-medium text-soft-foreground",
            week: "flex",
            day: "h-10 flex-1 p-0.5 text-center text-sm tabular-nums",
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
          {...props}
        />
      )}
    </div>
  );
}
