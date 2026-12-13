import Link from "next/link";
import { adminT } from "@/features/admin/i18n";
import type { Dashboard } from "../services";

type TopProduct = NonNullable<NonNullable<Dashboard["sales"]>["top_products"]>[number];

/**
 * The period's best sellers by pieces (SRS §6.2, up to 10 from the server), each with a bar against
 * the first one. A native <progress>: accessible, and no inline width style. A product deleted since
 * has no id and no link.
 */
export function TopProductsCard({ products }: { products: TopProduct[] }) {
  const t = adminT("Dashboard");
  const most = Math.max(1, ...products.map((product) => product.qty ?? 0));

  return (
    <section aria-labelledby="top-title" className="rounded-xl border border-line bg-card p-4 sm:p-5">
      <header className="flex items-center justify-between gap-3">
        <h2 id="top-title" className="text-lg/[1.3] font-bold">
          {t("topProducts")}
        </h2>
        <Link href="/admin/products" className="text-sm font-medium text-primary hover:underline">
          {t("allProducts")}
        </Link>
      </header>

      {products.length === 0 ? (
        <p className="mt-4 rounded-lg bg-muted px-4 py-8 text-center text-sm text-soft-foreground">{t("noSales")}</p>
      ) : (
        <ol className="mt-4 space-y-3.5">
          {products.map((product, index) => {
            const qty = product.qty ?? 0;
            return (
              <li key={`${product.product_id ?? "deleted"}-${index}`} className="grid gap-1.5">
                <div className="flex items-baseline justify-between gap-3">
                  {product.product_id ? (
                    <Link href={`/admin/products/${product.product_id}`} className="min-w-0 truncate font-medium hover:text-primary hover:underline">
                      {product.name}
                    </Link>
                  ) : (
                    <span className="min-w-0 truncate font-medium">{product.name}</span>
                  )}
                  <span className="shrink-0 text-[0.8125rem] text-soft-foreground tabular-nums">{t("pieces", { qty })}</span>
                </div>
                <progress
                  value={qty}
                  max={most}
                  aria-label={t("piecesOf", { name: product.name ?? "", qty })}
                  className="h-2 w-full appearance-none overflow-hidden rounded-full bg-muted [&::-moz-progress-bar]:rounded-full [&::-moz-progress-bar]:bg-primary [&::-webkit-progress-bar]:rounded-full [&::-webkit-progress-bar]:bg-muted [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-primary"
                />
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
