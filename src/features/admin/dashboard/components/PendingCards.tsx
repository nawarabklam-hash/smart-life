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
    <ul className="grid grid-cols-[repeat(auto-fit,minmax(14rem,1fr))] gap-3">
      {cards.map(({ key, icon: Icon }) => {
        const count = pending[key];
        if (count === null || count === undefined) return null;
        const waiting = count > 0;

        return (
          <li
            key={key}
            className={cn(
              "flex items-center gap-4 rounded-xl p-4 ring-1",
              waiting ? "bg-sidebar-accent ring-primary/20" : "bg-card ring-foreground/10",
            )}
          >
            <span
              className={cn(
                "flex size-11 shrink-0 items-center justify-center rounded-lg",
                waiting ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
              )}
            >
              <Icon className="size-5" aria-hidden />
            </span>
            <div className="min-w-0">
              <p className={cn("text-2xl/8 font-bold", !waiting && "text-muted-foreground")}>
                {formatCount(count)}
              </p>
              <p className="text-sm/5 text-pretty text-muted-foreground">{t(`pending.${key}`)}</p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
