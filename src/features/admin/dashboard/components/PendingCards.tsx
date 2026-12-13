import { Check } from "lucide-react";
import { StatCard } from "@/components/admin/StatCard";
import type { Tone } from "@/components/admin/tones";
import { adminT } from "@/features/admin/i18n";
import type { Dashboard } from "../services";

type PendingKey = keyof Dashboard["pending"];

/**
 * The "what needs action" items, most urgent first: where each card opens (the list filtered to
 * exactly what it counts) and its tone (amber waits for a decision, the rest by section).
 */
const items: { key: PendingKey; href: string; tone: Tone }[] = [
  { key: "receipts_to_review", href: "/admin/orders?status[]=PENDING_RECEIPT_REVIEW", tone: "amber" },
  { key: "cod_to_confirm", href: "/admin/orders?status[]=PENDING_CONFIRMATION", tone: "amber" },
  { key: "traders_pending", href: "/admin/traders", tone: "green" },
  { key: "products_pending_pricing", href: "/admin/products?pending_pricing=1", tone: "violet" },
  { key: "confirmed_not_shipped", href: "/admin/orders?status[]=CONFIRMED&status[]=PREPARING", tone: "blue" },
  { key: "out_for_delivery", href: "/admin/orders?status[]=OUT_FOR_DELIVERY", tone: "violet" },
  { key: "receipts_rejected", href: "/admin/orders?status[]=RECEIPT_REJECTED", tone: "red" },
];

/**
 * "What needs action" (SRS §6.2, owner's design): one card per item with something waiting, its
 * section's line on top, the count, what it is and a hint; the card opens the list. Items at zero
 * become quiet chips. A null count: no ability for it, not shown at all (SRS §6.1).
 */
export function PendingCards({ pending }: { pending: Dashboard["pending"] }) {
  const t = adminT("Dashboard");
  const shown = items.filter(({ key }) => pending[key] !== null && pending[key] !== undefined);
  const waiting = shown.filter(({ key }) => (pending[key] ?? 0) > 0);
  const clear = shown.filter(({ key }) => (pending[key] ?? 0) === 0);

  return (
    <section aria-labelledby="pending-title" className="space-y-3">
      <h2 id="pending-title" className="text-lg/7 font-semibold">
        {t("pendingTitle")}
      </h2>
      {waiting.length ? (
        <ul className="stagger grid grid-cols-2 gap-3 xl:grid-cols-4">
          {waiting.map(({ key, href, tone }) => (
            <li key={key}>
              <StatCard label={t(`pending.${key}`)} value={pending[key] ?? 0} tone={tone} href={href} hint={t(`pendingHint.${key}`)} />
            </li>
          ))}
        </ul>
      ) : null}
      {clear.length ? (
        <div className="flex flex-wrap items-center gap-2">
          <span className="flex items-center gap-1 text-sm text-soft-foreground">
            <Check className="size-4 text-success" aria-hidden />
            {waiting.length ? t("nothingPending") : t("allClear")}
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
