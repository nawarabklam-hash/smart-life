import Link from "next/link";
import { FileX, HandCoins, PackageCheck, ReceiptText, Tag, Truck, UserRoundCheck, type LucideIcon } from "lucide-react";
import type { components } from "@/lib/api/schema";
import { adminT } from "@/features/admin/i18n";
import { formatCount } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Dashboard } from "../services";

type OrderStatus = components["schemas"]["OrderStatus"];

type PendingKey = keyof Dashboard["pending"];

/**
 * `status`: the card opens the orders list filtered to that status. Only where one status is the
 * whole count: confirmed_not_shipped counts CONFIRMED and PREPARING, and the list filters one status.
 * Products and traders open their lists once those screens exist.
 */
const cards: { key: PendingKey; icon: LucideIcon; status?: OrderStatus }[] = [
  { key: "receipts_to_review", icon: ReceiptText, status: "PENDING_RECEIPT_REVIEW" },
  { key: "cod_to_confirm", icon: HandCoins, status: "PENDING_CONFIRMATION" },
  { key: "confirmed_not_shipped", icon: PackageCheck },
  { key: "out_for_delivery", icon: Truck, status: "OUT_FOR_DELIVERY" },
  { key: "receipts_rejected", icon: FileX, status: "RECEIPT_REJECTED" },
  { key: "products_pending_pricing", icon: Tag },
  { key: "traders_pending", icon: UserRoundCheck },
];

/**
 * "What needs action" cards, for both roles (SRS §6.2), plus "out for delivery" and "receipt
 * rejected" (AUDIT1), which no card showed before. A null count means the admin has no ability for
 * it: the card is not shown at all (SRS §6.1).
 */
export function PendingCards({ pending }: { pending: Dashboard["pending"] }) {
  const t = adminT("Dashboard");

  return (
    // Two columns on phones; from `sm` as many equal columns as fit (at least 12rem each).
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-[repeat(auto-fit,minmax(12rem,1fr))]">
      {cards.map(({ key, icon: Icon, status }) => {
        const count = pending[key];
        if (count === null || count === undefined) return null;
        const waiting = count > 0;
        const body = (
          <>
            <span
              className={cn(
                "flex size-10 shrink-0 items-center justify-center rounded-lg",
                waiting ? "bg-primary text-primary-foreground" : "bg-sidebar-accent text-primary",
              )}
            >
              <Icon className="size-5" aria-hidden />
            </span>
            <div className="min-w-0">
              <p className={cn("text-2xl/8 font-bold", waiting ? "text-primary" : "text-foreground")}>
                {formatCount(count)}
              </p>
              <p className="mt-0.5 text-sm/5 text-pretty text-muted-foreground">{t(`pending.${key}`)}</p>
            </div>
          </>
        );
        const card = cn(
          "flex h-full flex-col gap-3 rounded-xl p-4 ring-1",
          waiting ? "bg-sidebar-accent ring-primary/30" : "bg-card ring-foreground/10",
        );

        return (
          // On phones an odd last card spans both columns instead of sitting alone.
          <li key={key} className="max-sm:last:odd:col-span-2">
            {status ? (
              <Link
                href={`/admin/orders?status=${status}`}
                className={cn(
                  card,
                  "transition-[box-shadow,background-color] duration-300 hover:ring-primary/60 focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none",
                )}
              >
                {body}
              </Link>
            ) : (
              <div className={card}>{body}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
