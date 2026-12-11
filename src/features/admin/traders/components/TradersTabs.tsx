import Link from "next/link";
import { adminT } from "@/features/admin/i18n";
import { cn } from "@/lib/utils";
import { traderStatuses, tradersHref, type TradersQuery } from "../schemas";

/** The four status tabs of SRS §6.8. Real links: each tab is its own URL, and a new tab starts on page 1 with no search. */
export function TradersTabs({ query }: { query: TradersQuery }) {
  const t = adminT("Traders");

  return (
    <nav aria-label={t("tabsLabel")} className="-mx-1 overflow-x-auto px-1 pb-1">
      <ul className="flex w-max gap-1 rounded-xl bg-muted p-1">
        {traderStatuses.map((status) => {
          const current = status === query.status;
          return (
            <li key={status}>
              <Link
                href={tradersHref({ status })}
                aria-current={current ? "page" : undefined}
                className={cn(
                  "flex h-10 items-center rounded-lg px-4 text-sm font-medium whitespace-nowrap transition-colors duration-300",
                  current ? "bg-background text-foreground shadow-sm" : "text-soft-foreground hover:text-foreground",
                )}
              >
                {t(`tabs.${status}`)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
