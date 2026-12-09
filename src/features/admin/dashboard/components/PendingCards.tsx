import { HandCoins, PackageCheck, ReceiptText, Tag, UserRoundCheck, type LucideIcon } from "lucide-react";
import { adminT } from "@/features/admin/i18n";
import { formatCount } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Dashboard } from "../services";

type PendingKey = keyof Dashboard["pending"];

const cards: { key: PendingKey; icon: LucideIcon }[] = [
  { key: "receipts_to_review", icon: ReceiptText },
  { key: "cod_to_confirm", icon: HandCoins },
  { key: "confirmed_not_shipped", icon: PackageCheck },
  { key: "products_pending_pricing", icon: Tag },
  { key: "traders_pending", icon: UserRoundCheck },
];

/**
 * "What needs action" cards, for both roles (SRS §6.2). A null count means the admin has no
 * ability for it: the card is not shown at all (SRS §6.1). The cards will open the filtered lists
 * once the orders, products and traders screens exist; until then they are not links.
 */
export function PendingCards({ pending }: { pending: Dashboard["pending"] }) {
  const t = adminT("Dashboard");

  return (
    // Two columns on phones; from `sm` as many equal columns as fit, so 4 or 5 cards share one row.
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-[repeat(auto-fit,minmax(12rem,1fr))]">
      {cards.map(({ key, icon: Icon }) => {
        const count = pending[key];
        if (count === null || count === undefined) return null;
        const waiting = count > 0;

        return (
          <li
            key={key}
            className={cn(
              // On phones an odd last card (5 cards) spans both columns instead of sitting alone.
              "flex flex-col gap-3 rounded-xl p-4 ring-1 max-sm:last:odd:col-span-2",
              waiting ? "bg-sidebar-accent ring-primary/30" : "bg-card ring-foreground/10",
            )}
          >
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
          </li>
        );
      })}
    </ul>
  );
}
