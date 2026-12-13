"use client";

import { useState } from "react";
import Form from "next/form";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { CalendarDays, X } from "lucide-react";
import { buttonVariants } from "@/components/admin/ui/button";
import { DateField } from "@/components/admin/DateField";
import { cn } from "@/lib/utils";
import { periods, type PeriodQuery } from "../schemas";

/**
 * The sales card's header: its title, the period buttons (today, week, month: links, so the period
 * stays in the URL) and a calendar button that opens or closes the custom range panel. The panel
 * starts open while a custom range is in use. Its X closes it; if the custom range was in use, it also
 * goes back to the default month.
 */
export function PeriodPicker({ title, titleId, current }: { title: string; titleId: string; current: PeriodQuery }) {
  const t = useTranslations("Dashboard");
  const router = useRouter();
  const custom = current.period === "custom";
  const [open, setOpen] = useState(custom);
  // A custom range chosen (or left) through the URL opens (or closes) the panel with it.
  const [wasCustom, setWasCustom] = useState(custom);
  if (wasCustom !== custom) {
    setWasCustom(custom);
    setOpen(custom);
  }

  function close() {
    setOpen(false);
    if (custom) router.push("/admin");
  }

  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h2 id={titleId} className="text-lg/[1.3] font-bold">
          {title}
        </h2>
        <nav aria-label={t("periodLabel")} className="flex items-center gap-1 rounded-lg bg-muted p-1">
          {periods
            .filter((period) => period !== "custom")
            .map((period) => {
              const active = current.period === period;
              return (
                <Link
                  key={period}
                  href={period === "month" ? "/admin" : `/admin?period=${period}`}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "rounded-md px-3 py-1.5 text-sm font-medium transition-colors duration-200",
                    active ? "bg-primary text-primary-foreground shadow-sm" : "text-soft-foreground hover:bg-background hover:text-foreground",
                  )}
                >
                  {t(`period.${period}`)}
                </Link>
              );
            })}
          <button
            type="button"
            aria-label={t("period.custom")}
            title={t("period.custom")}
            aria-expanded={open}
            aria-controls="custom-range"
            onClick={() => setOpen((value) => !value)}
            className={cn(
              "flex size-8 items-center justify-center rounded-md transition-colors duration-200",
              custom || open ? "bg-primary text-primary-foreground shadow-sm" : "text-soft-foreground hover:bg-background hover:text-foreground",
            )}
          >
            <CalendarDays className="size-4" aria-hidden />
          </button>
        </nav>
      </header>

      {open ? (
        <div id="custom-range" className="mt-3 rounded-lg bg-muted/60 p-2">
          <div className="mb-2 flex items-center justify-between gap-2 ps-1">
            <p className="text-sm font-medium">{t("period.custom")}</p>
            <button
              type="button"
              onClick={close}
              aria-label={t("closeRange")}
              title={t("closeRange")}
              className="flex size-8 items-center justify-center rounded-md text-soft-foreground transition-colors duration-200 hover:bg-background hover:text-foreground"
            >
              <X className="size-4.5" aria-hidden />
            </button>
          </div>
          <Form action="/admin" className="grid grid-cols-2 items-end gap-2 sm:grid-cols-[1fr_1fr_auto]">
            <input type="hidden" name="period" value="custom" />
            <RangeField label={t("from")} name="from" defaultValue={custom ? current.from : undefined} />
            <RangeField label={t("to")} name="to" defaultValue={custom ? current.to : undefined} />
            <button type="submit" className={cn(buttonVariants(), "col-span-2 h-11 rounded-lg px-4 sm:col-span-1")}>
              {t("apply")}
            </button>
          </Form>
        </div>
      ) : null}
    </>
  );
}

/** A labelled Arabic date field of the custom range (its value travels in the GET form). */
function RangeField({ label, name, defaultValue }: { label: string; name: string; defaultValue?: string }) {
  return (
    <div className="grid min-w-0 gap-1">
      <span className="text-[0.8125rem] font-medium text-soft-foreground">{label}</span>
      <DateField name={name} defaultValue={defaultValue} clearable={false} />
    </div>
  );
}
