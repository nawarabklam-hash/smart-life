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
    // One toolbar row on wide screens (presets, then the range right after them); stacked on phones,
    // one full-width field per row so the dates never get squeezed.
    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:gap-4">
      {/* Segmented control: the active period is a filled primary pill. */}
      <nav aria-label={t("salesTitle")} className="grid grid-cols-3 rounded-xl bg-muted p-1 sm:inline-flex sm:w-fit">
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
                  "rounded-lg px-4 py-2 text-center text-sm font-medium transition-colors duration-300",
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

      <Form action="/admin" className="grid gap-2 sm:grid-cols-[1fr_1fr_auto] lg:flex lg:items-center">
        <input type="hidden" name="period" value="custom" />
        <DateField label={t("from")} name="from" active={custom} defaultValue={custom ? current.from : undefined} />
        <DateField label={t("to")} name="to" active={custom} defaultValue={custom ? current.to : undefined} />
        <button
          type="submit"
          className={cn(buttonVariants({ variant: custom ? "default" : "outline" }), "h-11 gap-1.5 rounded-xl px-4")}
        >
          <CalendarRange className="size-4" aria-hidden />
          {t("apply")}
        </button>
      </Form>
    </div>
  );
}

/** A date input with its label inside the same pill, so label and field never drift apart. */
function DateField({
  label,
  name,
  active,
  defaultValue,
}: {
  label: string;
  name: string;
  active: boolean;
  defaultValue?: string;
}) {
  return (
    <label
      className={cn(
        "flex h-11 min-w-0 items-center gap-2 rounded-xl ps-3 pe-2 text-sm font-medium transition-colors focus-within:ring-3 focus-within:ring-ring/50",
        active ? "bg-sidebar-accent text-primary" : "bg-muted text-muted-foreground",
      )}
    >
      {label}
      <Input
        type="date"
        name={name}
        required
        defaultValue={defaultValue}
        className="h-8 rounded-lg border-0 bg-background px-2 text-foreground focus-visible:ring-0 lg:w-auto"
      />
    </label>
  );
}
