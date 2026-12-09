import { adminT } from "@/features/admin/i18n";
import { formatCount, formatPrice } from "@/lib/format";
import type { Dashboard } from "../services";

type Sales = NonNullable<Dashboard["sales"]>;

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
        <p className="text-sm text-muted-foreground">
          {t("range", { from: sales.from, to: sales.to })}
        </p>
      ) : null}

      <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Stat label={t("ordersCount")} value={formatCount(sales.orders_count ?? 0)} />
        <Stat label={t("retailTotal")} value={formatPrice(sales.retail_total ?? "0.00")} money />
        <Stat label={t("wholesaleTotal")} value={formatPrice(sales.wholesale_total ?? "0.00")} money />
      </dl>

      <div className="rounded-xl p-4 ring-1 ring-foreground/10">
        <h3 className="mb-3 text-base font-semibold">{t("topProducts")}</h3>
        {topProducts.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("noSales")}</p>
        ) : (
          <ol className="divide-y">
            {topProducts.map((product, index) => (
              <li key={`${product.product_id ?? "deleted"}-${index}`} className="flex items-center gap-3 py-2.5">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-muted text-sm font-medium text-muted-foreground">
                  {index + 1}
                </span>
                <span className="min-w-0 flex-1 truncate">{product.name}</span>
                <span className="shrink-0 text-sm text-muted-foreground">{t("pieces", { qty: product.qty ?? 0 })}</span>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}

function Stat({ label, value, money = false }: { label: string; value: string; money?: boolean }) {
  return (
    <div className="rounded-xl p-4 ring-1 ring-foreground/10">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-2xl/8 font-bold">
        {money ? <span dir="ltr" className="inline-block">{value}</span> : value}
      </dd>
    </div>
  );
}
