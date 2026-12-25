import Link from "next/link";
import { Hourglass } from "lucide-react";
import { StatCard } from "@/components/admin/StatCard";
import { buttonVariants } from "@/components/admin/ui/button";
import { adminT } from "@/features/admin/i18n";
import { cn } from "@/lib/utils";

/** The traders page on its pending tab. */
const PENDING_TRADERS = "/admin/traders?status=pending";

/**
 * Over the customers list (owner's design): all accounts, the ones who signed up this month (opens the
 * list filtered to them), and, for an admin with traders.manage, the traders waiting for approval
 * (amber when there are some); then a bar while traders wait. Counts come from the API.
 * `pending` is undefined without the ability; null is a figure that could not be read.
 */
export function CustomersOverview({
  total,
  newThisMonth,
  newHref,
  pending,
}: {
  total: number | null;
  newThisMonth: number | null;
  newHref: string;
  pending: number | null | undefined;
}) {
  const t = adminT("Customers");

  return (
    <>
      <ul className={cn("stagger grid grid-cols-2 gap-3", pending === undefined ? "lg:grid-cols-2" : "lg:grid-cols-3")}>
        <li className={cn(pending !== undefined && "col-span-2 lg:col-span-1")}>
          <StatCard label={t("stats.total")} value={total} href="/admin/customers" />
        </li>
        {pending !== undefined ? (
          <li>
            <StatCard
              label={t("stats.pending")}
              value={pending}
              valueClassName={pending ? "text-warning" : undefined}
              href={PENDING_TRADERS}
            />
          </li>
        ) : null}
        <li>
          <StatCard label={t("stats.new")} value={newThisMonth} href={newHref} />
        </li>
      </ul>

      {pending ? (
        <div role="status" className="flex flex-wrap items-center gap-3 rounded-xl border border-notice-line bg-notice px-4 py-3">
          <Hourglass className="size-5 shrink-0 text-warning" aria-hidden />
          <p className="flex-1 font-semibold text-warning">{t("pendingBar", { count: pending })}</p>
          <Link
            href={PENDING_TRADERS}
            className={cn(buttonVariants({ variant: "outline" }), "h-9 rounded-lg border-notice-line bg-card px-4 text-warning hover:bg-card hover:text-warning")}
          >
            {t("pendingReview")}
          </Link>
        </div>
      ) : null}
    </>
  );
}
