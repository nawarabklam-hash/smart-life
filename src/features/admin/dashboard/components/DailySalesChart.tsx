import { adminT } from "@/features/admin/i18n";
import { formatDate, formatPrice, formatSyp } from "@/lib/format";
import type { Dashboard } from "../services";

type Day = NonNullable<NonNullable<Dashboard["sales"]>["daily"]>[number];

/** Today as a Damascus day ("2026-12-13"), to colour its bar. */
function damascusToday(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Damascus", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}

/**
 * The sales of each day of the period as bars (owner's design, REQ8 `sales.daily`): blue bars, today in
 * navy, the first day on the right (RTL). A plain SVG, no chart library. The bar heights only scale the
 * server's totals for drawing; every figure shown (on hover, and in the table for screen readers) is
 * the server's own.
 */
export function DailySalesChart({ days }: { days: Day[] }) {
  const t = adminT("Dashboard");
  const today = damascusToday();
  const most = Math.max(...days.map((day) => Number(day.total)), 0);
  const width = 12; // one slot per day in the drawing's own units
  const bar = 8;
  const height = 100;
  // Day numbers under the bars: every day for a short period, fewer for a long one.
  const every = days.length <= 14 ? 1 : days.length <= 31 ? 3 : 7;

  return (
    <section aria-labelledby="daily-title" className="rounded-xl border border-line bg-card p-4 sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h3 id="daily-title" className="text-base/[1.3] font-bold">
          {t("dailyTitle")}
        </h3>
        <p className="flex items-center gap-3 text-[0.8125rem] text-soft-foreground">
          <span className="flex items-center gap-1.5">
            <span aria-hidden className="size-2.5 rounded-xs bg-primary" />
            {t("dailyDay")}
          </span>
          <span className="flex items-center gap-1.5">
            <span aria-hidden className="size-2.5 rounded-xs bg-navy" />
            {t("dailyToday")}
          </span>
        </p>
      </div>

      <svg
        viewBox={`0 0 ${days.length * width} ${height}`}
        preserveAspectRatio="none"
        className="h-40 w-full"
        aria-hidden
      >
        {days.map((day, index) => {
          const value = Number(day.total);
          // Even a day with sales but a tiny total gets a visible sliver; an empty day a faint line.
          const h = most > 0 && value > 0 ? Math.max(2, (value / most) * (height - 4)) : 1;
          const x = (days.length - 1 - index) * width + (width - bar) / 2;
          const isToday = day.date === today;
          return (
            <rect
              key={day.date}
              x={x}
              y={height - h}
              width={bar}
              height={h}
              rx={1.5}
              className={value > 0 ? (isToday ? "fill-navy" : "fill-primary") : "fill-line"}
            >
              <title>{`${formatDate(`${day.date}T12:00:00+03:00`)}: ${formatPrice(day.total)}`}</title>
            </rect>
          );
        })}
      </svg>
      {/* The day numbers, first day on the right like the bars. */}
      <div aria-hidden dir="rtl" className="mt-1.5 flex text-center text-[0.8125rem] text-soft-foreground tabular-nums">
        {days.map((day, index) => (
          <span key={day.date} className="flex-1">
            {index % every === 0 || day.date === today ? Number(day.date.slice(8)) : ""}
          </span>
        ))}
      </div>

      {/* The same figures as a table, for screen readers (in a hidden box: a table ignores the 1px width). */}
      <div className="sr-only">
      <table>
        <caption>{t("dailyTitle")}</caption>
        <thead>
          <tr>
            <th scope="col">{t("dailyDate")}</th>
            <th scope="col">{t("ordersCount")}</th>
            <th scope="col">{t("salesTitle")}</th>
          </tr>
        </thead>
        <tbody>
          {days.map((day) => (
            <tr key={day.date}>
              <th scope="row">{formatDate(`${day.date}T12:00:00+03:00`)}</th>
              <td>{day.orders_count}</td>
              <td>
                {formatPrice(day.total)}
                {formatSyp(day.total_syp) ? ` (${t("syp", { amount: formatSyp(day.total_syp) ?? "" })})` : ""}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
    </section>
  );
}
