import Form from "next/form";
import Link from "next/link";
import { CalendarRange } from "lucide-react";
import { buttonVariants } from "@/components/admin/ui/button";
import { Input } from "@/components/admin/ui/input";
import { adminT } from "@/features/admin/i18n";
import { cn } from "@/lib/utils";
import { periods, type PeriodQuery } from "../schemas";

/**
 * Sales period (SRS §6.2): today, this week, this month (default), or a custom range.
 * Lives in the URL (CLAUDE.md, lists: filters in the URL), so it works without client JS and
 * survives a reload. The custom range is a GET form that submits `period=custom&from=&to=`.
 */
export function PeriodPicker({ current }: { current: PeriodQuery }) {
  const t = adminT("Dashboard");
  const custom = current.period === "custom";

  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
      {/* Segmented control: the active period is a filled primary pill. */}
      <nav aria-label={t("salesTitle")} className="inline-flex w-fit rounded-xl bg-muted p-1">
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
                  "rounded-lg px-4 py-2 text-sm font-medium transition-colors duration-300",
                  active
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:bg-background hover:text-foreground",
                )}
              >
                {t(`period.${period}`)}
              </Link>
            );
          })}
      </nav>

      <Form
        action="/admin"
        className={cn(
          "flex flex-wrap items-end gap-2 rounded-xl p-2 ring-1",
          custom ? "bg-sidebar-accent ring-primary/30" : "ring-foreground/10",
        )}
      >
        <input type="hidden" name="period" value="custom" />
        <label className="grid gap-1 text-xs text-muted-foreground">
          {t("from")}
          <Input type="date" name="from" required defaultValue={custom ? current.from : undefined} className="h-9 w-auto bg-background" />
        </label>
        <label className="grid gap-1 text-xs text-muted-foreground">
          {t("to")}
          <Input type="date" name="to" required defaultValue={custom ? current.to : undefined} className="h-9 w-auto bg-background" />
        </label>
        <button type="submit" className={cn(buttonVariants({ variant: custom ? "default" : "outline" }), "h-9 gap-1.5 px-3")}>
          <CalendarRange className="size-4" aria-hidden />
          {t("apply")}
        </button>
      </Form>
    </div>
  );
}
