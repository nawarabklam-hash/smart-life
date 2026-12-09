import Form from "next/form";
import Link from "next/link";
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

  return (
    <div className="space-y-3">
      <nav aria-label={t("salesTitle")} className="flex flex-wrap gap-2">
        {periods
          .filter((period) => period !== "custom")
          .map((period) => {
            const active = current.period === period;
            return (
              <Link
                key={period}
                href={period === "month" ? "/admin" : `/admin?period=${period}`}
                aria-current={active ? "page" : undefined}
                className={cn(buttonVariants({ variant: active ? "default" : "outline", size: "lg" }))}
              >
                {t(`period.${period}`)}
              </Link>
            );
          })}
      </nav>

      <Form action="/admin" className="flex flex-wrap items-end gap-2">
        <input type="hidden" name="period" value="custom" />
        <label className="grid gap-1 text-sm text-muted-foreground">
          {t("from")}
          <Input
            type="date"
            name="from"
            required
            defaultValue={current.period === "custom" ? current.from : undefined}
            className="h-10 w-auto"
          />
        </label>
        <label className="grid gap-1 text-sm text-muted-foreground">
          {t("to")}
          <Input
            type="date"
            name="to"
            required
            defaultValue={current.period === "custom" ? current.to : undefined}
            className="h-10 w-auto"
          />
        </label>
        <button
          type="submit"
          className={cn(buttonVariants({ variant: current.period === "custom" ? "default" : "outline", size: "lg" }), "h-10")}
        >
          {t("apply")}
        </button>
      </Form>
    </div>
  );
}
