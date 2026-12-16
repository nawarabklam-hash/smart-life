"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { CalendarClock, Minus, Plus, X } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/admin/ui/popover";
import { damascusInputOf, formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Calendar, dateToDay, dayToDate } from "./Calendar";

/** The quick minutes offered; a saved value on another minute is kept and shown with them. */
const MINUTES = [0, 15, 30, 45];

const pad = (n: number) => String(n).padStart(2, "0");

/** "2026-12-16T21:30" → its parts, or null for an empty / malformed value. */
function parse(value: string): { day: string; hour: number; minute: number } | null {
  const match = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})$/.exec(value);
  if (!match) return null;
  return { day: match[1] ?? "", hour: Number(match[2]), minute: Number(match[3]) };
}

/**
 * A date and time field for the admin (owner's request: never the browser's English mm/dd/yyyy
 * picker). Shows "16 كانون الأول 2026، 9:30 م" and opens the Arabic calendar with a time row under it:
 * the hour with − / +, the minute as quick chips, and ص / م. The value is Damascus wall time,
 * "Y-m-dTHH:mm" ("" for none), as the API reads a time without a zone (contract).
 */
export function DateTimeField({
  id,
  value,
  onChange,
  placeholder,
  invalid,
  defaultHour = 9,
}: {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  invalid?: boolean;
  /** The hour a newly picked day starts at (24h). */
  defaultHour?: number;
}) {
  const t = useTranslations("DateTimeField");
  const [open, setOpen] = useState(false);
  const parts = parse(value);
  const date = dayToDate(parts?.day);

  const set = (next: { day?: string; hour?: number; minute?: number }) => {
    const day = next.day ?? parts?.day ?? dateToDay(new Date());
    const hour = next.hour ?? parts?.hour ?? defaultHour;
    const minute = next.minute ?? parts?.minute ?? 0;
    onChange(`${day}T${pad(hour)}:${pad(minute)}`);
  };

  const hour = parts?.hour ?? defaultHour;
  const minute = parts?.minute ?? 0;
  const pm = hour >= 12;
  const hour12 = hour % 12 === 0 ? 12 : hour % 12;
  const minutes = MINUTES.includes(minute) ? MINUTES : [...MINUTES, minute].sort((a, b) => a - b);

  const chip = (selected: boolean) =>
    cn(
      "h-9 min-w-11 rounded-lg px-2.5 text-sm font-medium ring-1 transition-colors duration-150 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
      selected ? "bg-primary text-primary-foreground ring-primary" : "bg-card text-foreground ring-input hover:bg-muted",
    );
  const stepButton =
    "flex size-9 items-center justify-center rounded-lg text-soft-foreground ring-1 ring-input hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none";

  return (
    <div className="relative">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          id={id}
          aria-invalid={invalid || undefined}
          className={cn(
            "flex h-11 w-full items-center gap-2 rounded-lg border border-input bg-background ps-3 pe-10 text-start text-base transition-colors duration-150 outline-none hover:border-foreground/25 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive md:text-sm",
            !parts && "text-muted-foreground",
          )}
        >
          <CalendarClock className="size-4.5 shrink-0 text-soft-foreground" aria-hidden />
          {/* Damascus is UTC+3 all year, so the wall time reads back as the same instant. */}
          <span className="truncate">{parts ? formatDateTime(`${value}:00+03:00`) : (placeholder ?? t("pick"))}</span>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-auto p-2">
          <Calendar mode="single" selected={date} defaultMonth={date} onSelect={(picked) => picked && set({ day: dateToDay(picked) })} />

          <div className="grid gap-2.5 border-t border-line px-1 pt-3 pb-1" role="group" aria-label={t("time")}>
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-medium">{t("hour")}</span>
              <div className="flex items-center gap-1.5">
                <button type="button" className={stepButton} aria-label={t("earlier")} onClick={() => set({ hour: (hour + 23) % 24 })}>
                  <Minus className="size-4" aria-hidden />
                </button>
                <span className="w-10 text-center text-base font-semibold tabular-nums" aria-live="polite">
                  {hour12}
                </span>
                <button type="button" className={stepButton} aria-label={t("later")} onClick={() => set({ hour: (hour + 1) % 24 })}>
                  <Plus className="size-4" aria-hidden />
                </button>
                <div className="ms-1.5 flex gap-1" role="radiogroup" aria-label={t("period")}>
                  <button type="button" role="radio" aria-checked={!pm} className={chip(!pm)} onClick={() => pm && set({ hour: hour - 12 })}>
                    {t("am")}
                  </button>
                  <button type="button" role="radio" aria-checked={pm} className={chip(pm)} onClick={() => !pm && set({ hour: hour + 12 })}>
                    {t("pm")}
                  </button>
                </div>
              </div>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-medium">{t("minute")}</span>
              <div className="flex gap-1" role="radiogroup" aria-label={t("minute")}>
                {minutes.map((option) => (
                  <button
                    key={option}
                    type="button"
                    role="radio"
                    aria-checked={option === minute}
                    className={cn(chip(option === minute), "font-latin tabular-nums")}
                    onClick={() => set({ minute: option })}
                  >
                    :{pad(option)}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-1 flex items-center justify-between border-t border-line px-1 pt-2">
            <button
              type="button"
              onClick={() => {
                // Now in Damascus, whatever the device's own zone.
                onChange(damascusInputOf(new Date().toISOString()));
              }}
              className="rounded-md px-2 py-1 text-sm font-medium text-primary hover:bg-primary/10"
            >
              {t("now")}
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="h-9 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
            >
              {t("done")}
            </button>
          </div>
        </PopoverContent>
      </Popover>
      {parts ? (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label={t("clear")}
          className="absolute end-1.5 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <X className="size-4" aria-hidden />
        </button>
      ) : null}
    </div>
  );
}
