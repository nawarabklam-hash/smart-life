"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { CalendarDays, X } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/admin/ui/popover";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { dateToDay, dayToDate } from "./calendar-day";
import { LazyCalendar } from "./LazyCalendar";

/**
 * A date field for the admin (owner's request): shows the day in Arabic ("13 كانون الأول 2026") and
 * opens the Arabic calendar. Its value is the API's plain day, "Y-m-d". Controlled (`value` +
 * `onChange`, for react-hook-form) or not (`defaultValue`); with `name` a hidden input carries the
 * value, so plain GET forms keep working.
 */
export function DateField({
  id,
  name,
  value,
  defaultValue,
  onChange,
  placeholder,
  invalid,
  clearable = true,
  className,
}: {
  id?: string;
  name?: string;
  value?: string;
  defaultValue?: string;
  onChange?: (day: string) => void;
  placeholder?: string;
  invalid?: boolean;
  clearable?: boolean;
  className?: string;
}) {
  const t = useTranslations("DateField");
  const [own, setOwn] = useState(defaultValue ?? "");
  const [open, setOpen] = useState(false);
  const day = value ?? own;
  const date = dayToDate(day);

  function pick(next: string) {
    if (value === undefined) setOwn(next);
    onChange?.(next);
  }

  return (
    <div className={cn("relative", className)}>
      {name ? <input type="hidden" name={name} value={day} /> : null}
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          id={id}
          aria-invalid={invalid || undefined}
          className={cn(
            "flex h-11 w-full items-center gap-2 rounded-lg border border-input bg-background ps-3 pe-10 text-start text-base transition-colors duration-150 outline-none hover:border-foreground/25 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive md:text-sm",
            !date && "text-muted-foreground",
          )}
        >
          <CalendarDays className="size-4.5 shrink-0 text-soft-foreground" aria-hidden />
          <span className="truncate">{date ? formatDate(`${day}T12:00:00+03:00`) : (placeholder ?? t("pick"))}</span>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-auto p-2">
          <LazyCalendar
            mode="single"
            selected={date}
            defaultMonth={date}
            onSelect={(picked) => {
              if (picked) pick(dateToDay(picked));
              setOpen(false);
            }}
          />
          <div className="flex items-center justify-between border-t border-line px-1 pt-2">
            <button
              type="button"
              onClick={() => {
                pick(dateToDay(new Date()));
                setOpen(false);
              }}
              className="rounded-md px-2 py-1 text-sm font-medium text-primary hover:bg-primary/10"
            >
              {t("today")}
            </button>
            {clearable && day ? (
              <button
                type="button"
                onClick={() => {
                  pick("");
                  setOpen(false);
                }}
                className="rounded-md px-2 py-1 text-sm text-soft-foreground hover:bg-muted"
              >
                {t("clear")}
              </button>
            ) : null}
          </div>
        </PopoverContent>
      </Popover>
      {clearable && day ? (
        <button
          type="button"
          onClick={() => pick("")}
          aria-label={t("clear")}
          className="absolute end-1.5 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <X className="size-4" aria-hidden />
        </button>
      ) : null}
    </div>
  );
}
