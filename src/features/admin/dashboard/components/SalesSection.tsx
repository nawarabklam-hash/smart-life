import { Boxes, ShoppingBag, Store, TrendingUp, type LucideIcon } from "lucide-react";
import { adminT } from "@/features/admin/i18n";
import { formatCount, formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Dashboard } from "../services";

type Sales = NonNullable<Dashboard["sales"]>;

/** Dates are LTR inside Arabic text: isolate them so "2000-02-22" is not shown reversed. */
const ltrDate = (chunks: React.ReactNode) => <bdi dir="ltr">{chunks}</bdi>;

/**
 * Owner-only sales for the period (SRS §6.2): order count, retail and wholesale totals each on
 * its own, and the top 10 products by pieces. Figures come from the server as they are.
 */
export function SalesSection({ sales }: { sales: Sales }) {
  const t = adminT("Dashboard");
  const topProducts = sales.top_products ?? [];

  return (
    <div className="space-y-4">
      {sales.from && sales.to ? (
        <p className="text-sm text-muted-foreground">{t.rich("range", { from: sales.from, to: sales.to, d: ltrDate })}</p>
      ) : null}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Stat icon={ShoppingBag} label={t("ordersCount")} value={formatCount(sales.orders_count ?? 0)} />
        <Stat icon={Store} label={t("retailTotal")} value={formatPrice(sales.retail_total ?? "0.00")} money />
        <Stat icon={Boxes} label={t("wholesaleTotal")} value={formatPrice(sales.wholesale_total ?? "0.00")} money />
      </div>

      <div className="rounded-xl p-4 ring-1 ring-foreground/10">
        <h3 className="mb-3 flex items-center gap-2 text-base font-semibold">
          <TrendingUp className="size-5 text-primary" aria-hidden />
          {t("topProducts")}
        </h3>
        {topProducts.length === 0 ? (
          <p className="rounded-lg bg-muted px-4 py-6 text-center text-sm text-muted-foreground">{t("noSales")}</p>
        ) : (
          <ol className="divide-y">
            {topProducts.map((product, index) => (
              <li key={`${product.product_id ?? "deleted"}-${index}`} className="flex items-center gap-3 py-2.5">
                <span
                  className={cn(
                    "flex size-7 shrink-0 items-center justify-center rounded-md text-sm font-semibold",
                    index < 3 ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
                  )}
                >
                  {index + 1}
                </span>
                <span className="min-w-0 flex-1 truncate">{product.name}</span>
                <span className="shrink-0 rounded-full bg-sidebar-accent px-2.5 py-0.5 text-sm font-medium text-primary">
                  {t("pieces", { qty: product.qty ?? 0 })}
                </span>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}

function Stat({ icon: Icon, label, value, money = false }: { icon: LucideIcon; label: string; value: string; money?: boolean }) {
  return (
    <div className="flex items-center gap-4 rounded-xl p-4 ring-1 ring-foreground/10">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-sidebar-accent text-primary">
        <Icon className="size-5" aria-hidden />
      </span>
      <div className="min-w-0">
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className="mt-0.5 text-2xl/8 font-bold">
          {money ? <span dir="ltr" className="inline-block">{value}</span> : value}
        </p>
      </div>
    </div>
  );
}
