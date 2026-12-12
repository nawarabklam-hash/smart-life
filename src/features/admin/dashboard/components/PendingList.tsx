import Link from "next/link";
import { Check, ChevronLeft } from "lucide-react";
import { adminT } from "@/features/admin/i18n";
import { formatCount } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Dashboard } from "../services";

type PendingKey = keyof Dashboard["pending"];

/**
 * The "what needs action" items, most urgent first. `href`: where the row opens. Orders open the
 * list filtered to that status, only where one status is the whole count: confirmed_not_shipped counts
 * CONFIRMED and PREPARING, and the list filters one (BACKEND_REQUESTS item 1), so it has no link yet.
 * `urgent`: waits for the team's decision on an order (filled count).
 */
const items: { key: PendingKey; href?: string; urgent?: boolean }[] = [
  { key: "receipts_to_review", href: "/admin/orders?status=PENDING_RECEIPT_REVIEW", urgent: true },
  { key: "cod_to_confirm", href: "/admin/orders?status=PENDING_CONFIRMATION", urgent: true },
  { key: "traders_pending", href: "/admin/traders" },
  { key: "products_pending_pricing", href: "/admin/products?pending_pricing=1" },
  { key: "confirmed_not_shipped" },
  { key: "out_for_delivery", href: "/admin/orders?status=OUT_FOR_DELIVERY" },
  { key: "receipts_rejected", href: "/admin/orders?status=RECEIPT_REJECTED" },
];

/**
 * "What needs action" (SRS §6.2, AUDIT1), for both roles: one row per item that has something
 * waiting (count, what it is, and a link to act on it), and the items at zero as quiet chips below.
 * A null count means the admin has no ability for it: not shown at all (SRS §6.1).
 */
export function PendingList({ pending }: { pending: Dashboard["pending"] }) {
  const t = adminT("Dashboard");
  const shown = items.filter(({ key }) => pending[key] !== null && pending[key] !== undefined);
  const waiting = shown.filter(({ key }) => (pending[key] ?? 0) > 0);
  const clear = shown.filter(({ key }) => (pending[key] ?? 0) === 0);

  return (
    <section aria-labelledby="pending-title" className="overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10">
      <h2 id="pending-title" className="border-b px-4 py-3 text-lg/7 font-semibold sm:px-5">
        {t("pendingTitle")}
      </h2>

      {waiting.length > 0 ? (
        <ul className="divide-y">
          {waiting.map(({ key, href, urgent }) => {
            const body = (
              <>
                <span
                  className={cn(
                    "flex h-9 min-w-11 shrink-0 items-center justify-center rounded-lg px-2 text-base font-bold tabular-nums",
                    urgent ? "bg-primary text-primary-foreground" : "bg-sidebar-accent text-primary ring-1 ring-primary/20",
                  )}
                >
                  {formatCount(pending[key] ?? 0)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{t(`pending.${key}`)}</span>
                  <span className="block text-sm text-soft-foreground">{t(`pendingHint.${key}`)}</span>
                </span>
                {href ? (
                  <span className="flex shrink-0 items-center gap-0.5 text-sm font-medium text-primary">
                    {t(`pendingAction.${key}`)}
                    <ChevronLeft className="size-4" aria-hidden />
                  </span>
                ) : null}
              </>
            );
            const row = "flex min-h-16 items-center gap-3 px-4 py-3 sm:px-5";
            return (
              <li key={key}>
                {href ? (
                  <Link
                    href={href}
                    className={cn(row, "transition-colors duration-200 hover:bg-primary/5 focus-visible:bg-primary/5 focus-visible:outline-none")}
                  >
                    {body}
                  </Link>
                ) : (
                  <div className={row}>{body}</div>
                )}
              </li>
            );
          })}
        </ul>
      ) : null}

      {clear.length > 0 ? (
        <div className={cn("flex flex-wrap items-center gap-2 bg-muted/50 px-4 py-3 sm:px-5", waiting.length > 0 && "border-t")}>
          <span className="flex items-center gap-1 text-sm text-soft-foreground">
            <Check className="size-4 text-success" aria-hidden />
            {waiting.length > 0 ? t("nothingPending") : t("allClear")}
          </span>
          <ul className="contents">
            {clear.map(({ key }) => (
              <li key={key} className="rounded-full bg-background px-3 py-1 text-sm text-soft-foreground ring-1 ring-foreground/10">
                {t(`pendingShort.${key}`)}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}
