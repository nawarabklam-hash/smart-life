import Link from "next/link";
import { Check, ChevronLeft } from "lucide-react";
import { tones, type Tone } from "@/components/admin/tones";
import { adminT } from "@/features/admin/i18n";
import { formatCount } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Dashboard } from "../services";

/** `product_requests` gets its row with its screen (REQ20). */
type PendingKey = Exclude<keyof Dashboard["pending"], "product_requests">;

/**
 * The "what needs action" items, most urgent first: where each row opens (the list filtered to
 * exactly what it counts) and its tone (amber waits for a decision, the rest by section).
 */
const items: { key: PendingKey; href: string; tone: Tone }[] = [
  { key: "receipts_to_review", href: "/admin/orders?status[]=PENDING_RECEIPT_REVIEW", tone: "warning" },
  { key: "cod_to_confirm", href: "/admin/orders?status[]=PENDING_CONFIRMATION", tone: "warning" },
  { key: "traders_pending", href: "/admin/traders", tone: "sales" },
  { key: "products_pending_pricing", href: "/admin/products?pending_pricing=1", tone: "catalog" },
  // Two rows since REQ8: accepted but not started, and being prepared, each opening its own tab.
  { key: "confirmed", href: "/admin/orders?status[]=CONFIRMED", tone: "info" },
  { key: "preparing", href: "/admin/orders?status[]=PREPARING", tone: "info" },
  { key: "out_for_delivery", href: "/admin/orders?status[]=OUT_FOR_DELIVERY", tone: "info" },
  { key: "receipts_rejected", href: "/admin/orders?status[]=RECEIPT_REJECTED", tone: "danger" },
];

/**
 * "What needs action" (SRS §6.2, owner's design): a card with how many things wait in all, one row per
 * item with something waiting (its tone's dot, what it is, a hint, the count and an action that opens
 * its list), and the items at zero as quiet chips under it. A null count: no ability, not shown (SRS §6.1).
 */
export function PendingCards({ pending }: { pending: Dashboard["pending"] }) {
  const t = adminT("Dashboard");
  const shown = items.filter(({ key }) => pending[key] !== null && pending[key] !== undefined);
  const waiting = shown.filter(({ key }) => (pending[key] ?? 0) > 0);
  const clear = shown.filter(({ key }) => (pending[key] ?? 0) === 0);
  const total = waiting.reduce((sum, { key }) => sum + (pending[key] ?? 0), 0);

  return (
    <section aria-labelledby="pending-title" className="space-y-3">
      <div className="overflow-hidden rounded-xl border border-line bg-card">
        <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-5">
          <h2 id="pending-title" className="text-lg/[1.3] font-bold">
            {t("pendingTitle")}
          </h2>
          {total ? (
            <span className="rounded-full bg-warning-soft px-2.5 py-0.5 text-sm font-semibold text-warning tabular-nums">
              {t("pendingTotal", { count: total })}
            </span>
          ) : null}
        </div>
        {waiting.length ? (
          <ul className="stagger divide-y divide-line">
            {waiting.map(({ key, href, tone }) => (
              <li key={key}>
                <Link
                  href={href}
                  className="group flex min-h-16 items-center gap-3 px-4 py-3 transition-colors duration-150 hover:bg-row-hover focus-visible:bg-row-hover focus-visible:outline-none sm:px-5"
                >
                  <span aria-hidden className={cn("size-2.5 shrink-0 rounded-full", tones[tone].dot)} />
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{t(`pending.${key}`)}</span>
                    <span className="block text-sm text-soft-foreground">{t(`pendingHint.${key}`)}</span>
                  </span>
                  <span className="text-2xl/8 font-bold tabular-nums">{formatCount(pending[key] ?? 0)}</span>
                  {/* A small button look (owner): brand-ink on a light tint of the primary, 6:1. */}
                  <span className="flex min-h-10 shrink-0 items-center gap-1 rounded-[10px] bg-primary/10 px-3.5 py-2 text-sm font-semibold text-brand-ink transition-colors duration-150 group-hover:bg-primary/15">
                    {t(`pendingAction.${key}`)}
                    <ChevronLeft className="size-4" aria-hidden />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="flex items-center gap-2 px-4 py-5 text-sm text-soft-foreground sm:px-5">
            <Check className="size-4.5 text-success" aria-hidden />
            {t("allClear")}
          </p>
        )}
      </div>
      {clear.length && waiting.length ? (
        <div className="flex flex-wrap items-center gap-2">
          <span className="flex items-center gap-1 text-sm text-soft-foreground">
            <Check className="size-4 text-success" aria-hidden />
            {t("nothingPending")}
          </span>
          <ul className="contents">
            {clear.map(({ key }) => (
              <li key={key} className="rounded-full border border-line bg-card px-3 py-1 text-sm text-soft-foreground">
                {t(`pendingShort.${key}`)}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}
