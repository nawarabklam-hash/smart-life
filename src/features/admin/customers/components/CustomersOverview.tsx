import Link from "next/link";
import { Hourglass } from "lucide-react";
import { StatCard } from "@/components/admin/StatCard";
import { buttonVariants } from "@/components/admin/ui/button";
import { adminT } from "@/features/admin/i18n";
import { cn } from "@/lib/utils";

/** The traders page's tabs: pending is its default tab (no status in the URL). */
const PENDING_TRADERS = "/admin/traders";
const APPROVED_TRADERS = "/admin/traders?status=approved";

/**
 * Over the customers list (owner's design): the total, and for an admin with traders.manage the
 * traders waiting for approval (amber when there are some) and the approved ones, each opening its
 * list; then a bar while traders wait. Counts come from the API. `traders` is null without the ability.
 */
export function CustomersOverview({ total, traders }: { total: number; traders: { pending: number; approved: number } | null }) {
  const t = adminT("Customers");
  const pending = traders?.pending ?? 0;

  return (
    <>
      <ul className="stagger grid grid-cols-2 gap-3 lg:grid-cols-3">
        <li className="col-span-2 lg:col-span-1">
          <StatCard label={t("stats.total")} value={total} href="/admin/customers" />
        </li>
        {traders ? (
          <>
            <li>
              <StatCard
                label={t("stats.pending")}
                value={pending}
                valueClassName={pending > 0 ? "text-warning" : undefined}
                href={PENDING_TRADERS}
              />
            </li>
            <li>
              <StatCard label={t("stats.approved")} value={traders.approved} href={APPROVED_TRADERS} />
            </li>
          </>
        ) : null}
      </ul>

      {pending > 0 ? (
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
