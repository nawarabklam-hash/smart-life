"use client";

import { Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { OldPrice, SypPrice } from "@/components/product/Price";
import { ApiImage } from "@/components/ui/ApiImage";
import { Logo } from "@/components/ui/Logo";
import { Notice } from "@/components/ui/Notice";
import { QtyStepper } from "@/components/ui/QtyStepper";
import { Link } from "@/i18n/navigation";
import type { CartLine } from "@/lib/api/types";
import { links } from "@/lib/links";
import { cn } from "@/lib/utils";
import type { CartMode } from "../cart-session";
import { useLineQty, type CartActions } from "../hooks";

/** The line cannot be bought at all: faded, no counter, its price replaced by the reason (owner's cart spec). */
function isGone(line: CartLine) {
  return line.status === "unavailable" || line.status === "removed";
}

/**
 * One cart line (owner's cart spec).
 * Phones: picture 68px | name, option, then counter and price; the bin at the top end.
 * Desktop (owner, 2026-12-21): picture 80px | name, option and "Remove" (takes the rest) | counter,
 * then 24px, then the price in a fixed 130px, so every counter and price line up in one column.
 * The notes the server asks for sit under the line: wholesale hint (with "+X"), price changed,
 * not enough stock.
 */
export function CartLineItem({
  line,
  mode,
  actions,
}: {
  line: CartLine;
  mode: CartMode;
  actions: CartActions;
}) {
  const t = useTranslations("Cart");
  const tp = useTranslations("Product");
  const gone = isGone(line);
  const { qty, change, cancel } = useLineQty(line, mode, actions);
  const remove = () => {
    cancel();
    actions.remove(line);
  };
  const href = links.product(line.product.slug, line.variant_id);
  // The server sends a hint only to an approved trader below the product's threshold.
  const needed = line.wholesale_hint?.qty_needed ?? 0;

  return (
    <li className="border-b border-border py-4 last:border-b-0 lg:first:pt-0 lg:last:pb-0">
      <div
        className={cn(
          "grid grid-cols-[4.25rem_minmax(0,1fr)_auto] gap-x-3 lg:grid-cols-[5rem_minmax(0,1fr)_auto_8.125rem] lg:items-center lg:gap-x-5",
          gone && "opacity-60",
        )}
      >
        <Link
          href={href}
          tabIndex={-1}
          aria-hidden
          className="row-span-2 size-17 overflow-hidden rounded-card bg-surface-muted lg:row-span-1 lg:size-20"
        >
          {line.product.image ? (
            <ApiImage image={line.product.image} alt="" sizes="80px" className="size-full object-contain" />
          ) : (
            <div className="grid size-full place-items-center">
              <Logo withText={false} title="" className="h-auto w-[40%] opacity-25" />
            </div>
          )}
        </Link>

        <div className="col-start-2 row-start-1 min-w-0">
          <Link
            href={href}
            className="line-clamp-2 rounded-sm text-sm/5 font-bold hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            {line.product.name}
          </Link>
          {line.variant_label ? <p className="mt-0.5 truncate text-[11px] text-fg-muted">{line.variant_label}</p> : null}
          <button
            type="button"
            onClick={remove}
            aria-label={t("removeItem", { name: line.product.name })}
            className={cn(
              "mt-1.5 hidden min-h-8 rounded-sm text-xs font-semibold underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-primary lg:inline",
              gone ? "text-danger" : "text-fg-muted",
            )}
          >
            {t("remove")}
          </button>
        </div>

        <button
          type="button"
          onClick={remove}
          aria-label={t("removeItem", { name: line.product.name })}
          className={cn(
            "col-start-3 row-start-1 -me-2.5 -mt-2.5 grid size-11 place-items-center self-start justify-self-end rounded-full hover:bg-surface-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary lg:hidden",
            gone ? "text-danger" : "text-fg-muted",
          )}
        >
          <Trash2 className="size-4.5" aria-hidden />
        </button>

        <div className="col-start-2 row-start-2 mt-2 self-end lg:col-start-3 lg:row-start-1 lg:mt-0 lg:self-center">
          {gone ? null : (
            <QtyStepper
              qty={qty}
              onChange={change}
              size="sm"
              labels={{ quantity: tp("quantity"), decrease: tp("decrease"), increase: tp("increase") }}
            />
          )}
        </div>

        <div className="col-start-3 row-start-2 mt-2 self-end text-end lg:col-start-4 lg:row-start-1 lg:ms-1 lg:mt-0 lg:self-center">
          <LinePrice line={line} />
        </div>
      </div>

      <div className="mt-2 space-y-1.5 ps-20 empty:hidden lg:ps-25">
        {needed > 0 ? (
          <Notice
            tone="info"
            action={
              <button
                type="button"
                onClick={() => change(line.qty + needed)}
                aria-label={t("wholesaleAddLabel", { count: needed })}
                className="-my-1 min-h-8 shrink-0 rounded-full bg-surface px-3 text-xs font-bold text-primary-on-soft hover:bg-brand-soft-hover focus-visible:outline-2 focus-visible:outline-primary"
                dir="ltr"
              >
                +{needed}
              </button>
            }
          >
            {t.rich("wholesaleHint", {
              count: needed,
              price: () => <SypPrice value={line.wholesale_hint?.wholesale_unit_price_syp} short className="font-bold" />,
            })}
          </Notice>
        ) : null}
        {line.status === "price_changed" ? <Notice tone="warning">{t("priceChanged")}</Notice> : null}
        {line.status === "not_enough_stock" ? <Notice tone="danger">{t("notEnoughStock")}</Notice> : null}
      </div>
    </li>
  );
}

/**
 * The line's price in short pounds: its total in bold (with the "Wholesale" badge from `price_type`,
 * as on the cards), then the unit price for multiple pieces. A changed price shows the previous
 * unit price next to the current unit price. Unavailable lines show the reason in red.
 */
function LinePrice({ line }: { line: CartLine }) {
  const t = useTranslations("Cart");
  const tp = useTranslations("Product");
  if (isGone(line)) {
    return <p className="text-sm font-bold text-danger">{line.status === "removed" ? t("removed") : t("unavailable")}</p>;
  }
  const total = line.line_total_syp ?? null;
  const previous = line.status === "price_changed" ? line.previous_unit_price_syp : null;
  const showPerUnit = line.qty > 1 && total !== null;
  const previousPrice = previous == null ? null : <OldPrice value={previous} short label={t("previousPrice")} className="text-[11px] whitespace-nowrap" />;
  return (
    <div className="space-y-0.5">
      <div className="flex flex-wrap items-center justify-end gap-x-1.5 gap-y-0.5">
        <SypPrice value={total ?? line.unit_price_syp} short className="text-sm font-bold whitespace-nowrap" />
        {line.price_type === "wholesale" ? (
          <span className="rounded-md bg-brand-soft px-1.5 py-0.5 text-[11px] font-bold text-primary-on-soft">{tp("wholesaleBadge")}</span>
        ) : null}
        {showPerUnit ? null : previousPrice}
      </div>
      {showPerUnit ? (
        <p className="flex flex-wrap justify-end gap-x-1.5 text-[11px] whitespace-nowrap text-fg-muted">
          <span>{t.rich("perUnit", { price: () => <SypPrice value={line.unit_price_syp} short /> })}</span>
          {previousPrice}
        </p>
      ) : null}
      {previous == null && line.price_type === "retail" && line.compare_at_price_syp ? (
        <OldPrice value={line.compare_at_price_syp} short className="block text-[11px] whitespace-nowrap" />
      ) : null}
    </div>
  );
}
