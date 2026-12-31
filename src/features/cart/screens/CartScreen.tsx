"use client";

import { PhonePage } from "@/components/layout/PhonePage";
import { ShoppingCart } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { ContinueShopping } from "@/components/layout/ContinueShopping";
import { PageTopBar } from "@/components/layout/PageTopBar";
import { SypPrice } from "@/components/product/Price";
import { buttonStyles } from "@/components/ui/button-styles";
import { card, pageBlock } from "@/components/ui/card-styles";
import { Notice } from "@/components/ui/Notice";
import { Link } from "@/i18n/navigation";
import type { Cart, PaymentMethod } from "@/lib/api/types";
import { links } from "@/lib/links";
import { cn } from "@/lib/utils";
import type { CartMode } from "../cart-session";
import { CartLineItem } from "../components/CartLineItem";
import { useCart, useCartActions } from "../hooks";

/**
 * /cart (TD §8.1, owner's cart spec). Client side: the cart lives in the browser (a guest) or is
 * read through the BFF (signed in). Phones: its own top bar (Back, "Cart (3)") and a fixed bottom
 * bar with "Checkout · total" in place of the store's (globals.css, data-page="cart"). Desktop: the
 * lines in one card, then a sticky summary card of 320px; both cards start at the same top.
 */
export function CartScreen({ paymentMethods }: { paymentMethods: PaymentMethod[] }) {
  const t = useTranslations("Cart");
  const view = useCart();
  const actions = useCartActions(view.mode);
  const { cart } = view;
  const count = cart?.item_count ?? null;
  const title = count ? t("titleCount", { count }) : t("title");

  return (
    <PhonePage page="cart" className="pb-32 lg:pb-16">
      <PageTopBar title={title} backLabel={t("back")} />
      <div className="mx-auto w-full max-w-7xl px-4 pt-4 lg:px-6 lg:pt-0">
        <ContinueShopping label={t("continueShopping")} className="mt-8" />
        <h1 className="mb-2 text-2xl font-bold max-lg:sr-only lg:mt-2">{title}</h1>

        {view.empty ? (
          <EmptyCart />
        ) : view.error ? (
          <div className="py-16 text-center">
            <p className="text-sm text-fg-muted">{t("loadError")}</p>
            <button type="button" onClick={view.retry} className={buttonStyles({ variant: "secondary", className: "mt-4" })}>
              {t("retry")}
            </button>
          </div>
        ) : !cart ? (
          <CartSkeleton />
        ) : (
          <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start lg:gap-6">
            <section aria-label={t("lines")}>
              <ul className={cn(card, "px-3 lg:px-5 lg:py-4 dark:bg-surface-card")}>
                {cart.lines.map((line) => (
                  <CartLineItem key={line.variant_id} line={line} mode={view.mode} actions={actions} />
                ))}
              </ul>
              {cart.has_blocking_lines ? <BlockingNotice cart={cart} onRemove={() => actions.removeUnavailable(cart)} /> : null}
            </section>
            <Summary cart={cart} mode={view.mode} updating={view.updating || actions.saving} paymentMethods={paymentMethods} />
          </div>
        )}
      </div>
    </PhonePage>
  );
}

/** A line blocks the order (SRS §5.1): say so, and offer to remove the unavailable ones at once. */
function BlockingNotice({ cart, onRemove }: { cart: Cart; onRemove: () => void }) {
  const t = useTranslations("Cart");
  const unavailable = cart.lines.some((line) => line.status === "unavailable" || line.status === "removed");
  return (
    <Notice
      tone="danger"
      size="md"
      className="mt-4"
      action={
        unavailable ? (
          <button
            type="button"
            onClick={onRemove}
            className="min-h-9 shrink-0 rounded-full bg-surface px-3 text-xs font-bold text-on-danger-soft hover:opacity-90 focus-visible:outline-2 focus-visible:outline-primary"
          >
            {t("removeUnavailable")}
          </button>
        ) : null
      }
    >
      {unavailable ? t("blocking") : t("blockingQty")}
    </Notice>
  );
}

/**
 * The total and "Checkout" (owner's cart spec). Phones: the total under the lines and the button in a
 * bar fixed to the bottom. Desktop: a sticky card with the button and the payment methods.
 * A guest signs in first and comes back to the cart, now merged into the account (contract:
 * ordering needs an account). The button waits while the cart blocks or is being re-priced.
 */
function Summary({ cart, mode, updating, paymentMethods }: { cart: Cart; mode: CartMode; updating: boolean; paymentMethods: PaymentMethod[] }) {
  const t = useTranslations("Cart");
  const tp = useTranslations("Product");
  const locale = useLocale();
  const blocked = cart.has_blocking_lines || updating || cart.lines.length === 0;
  const methods = new Intl.ListFormat(locale, { type: "disjunction" }).format(paymentMethods.map((method) => tp(`paymentMethods.${method}`)));

  return (
    <aside
      aria-label={t("summary")}
      className={cn(card, "mt-4 p-4 lg:sticky lg:top-35 lg:mt-0 lg:p-5 dark:bg-surface-card")}
    >
      <h2 className="mb-3 text-base font-bold max-lg:sr-only">{t("summary")}</h2>
      <div className={cn("flex items-baseline justify-between gap-3 transition-opacity", updating && "opacity-60")} aria-busy={updating}>
        <span className="text-sm">{t("total", { count: cart.item_count })}</span>
        <SypPrice value={cart.subtotal_syp} short className="text-lg font-bold whitespace-nowrap" />
      </div>
      <p className="mt-1 text-[11px] text-fg-muted">{t("nextStep")}</p>

      <div data-phone-actions className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface px-4 pt-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom,0px))] lg:static lg:mt-5 lg:border-0 lg:bg-transparent lg:p-0">
        <div className="mx-auto max-w-lg lg:max-w-none">
          <CheckoutButton cart={cart} mode={mode} disabled={blocked} />
        </div>
      </div>
      {paymentMethods.length > 0 ? <p className="mt-3 text-xs text-fg-muted max-lg:hidden">{t("payment", { methods })}</p> : null}
    </aside>
  );
}

function CheckoutButton({ cart, mode, disabled }: { cart: Cart; mode: CartMode; disabled: boolean }) {
  const t = useTranslations("Cart");
  const className = buttonStyles({ className: "h-12 w-full text-base font-bold" });
  const label = t.rich("checkoutWithTotal", { total: () => <SypPrice value={cart.subtotal_syp} short /> });
  if (disabled) {
    return (
      <button type="button" disabled className={className}>
        {label}
      </button>
    );
  }
  return (
    <Link href={mode === "user" ? links.checkout() : links.login(links.cart())} className={className}>
      {label}
    </Link>
  );
}

function EmptyCart() {
  const t = useTranslations("Cart");
  return (
    <div className={cn(card, "mt-4 flex flex-col items-center px-4 py-16 text-center lg:mt-0 dark:bg-surface-card")}>
      <span className="grid size-24 place-items-center rounded-full bg-brand-soft text-primary-on-soft">
        <ShoppingCart className="size-11" aria-hidden />
      </span>
      <h2 className="mt-5 text-lg font-bold">{t("empty.title")}</h2>
      <p className="mt-1 text-sm text-fg-muted">{t("empty.text")}</p>
      <Link href={links.home()} className={buttonStyles({ className: "mt-6 px-8" })}>
        {t("empty.cta")}
      </Link>
    </div>
  );
}

/** While the cart loads: three line shapes that pulse (still for "reduce motion"). */
function CartSkeleton() {
  const t = useTranslations("Cart");
  return (
    <div role="status" aria-label={t("loading")} className="lg:grid lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start lg:gap-6">
      <ul className={cn(card, "px-3 lg:px-5 lg:py-4 dark:bg-surface-card")}>
        {[0, 1, 2].map((index) => (
          <li key={index} className="flex gap-3 border-b border-border py-4 last:border-b-0 lg:first:pt-0 lg:last:pb-0">
            <div className="size-17 shrink-0 animate-pulse rounded-card bg-surface-muted lg:bg-border motion-reduce:animate-none lg:size-20" />
            <div className="flex-1 space-y-2 pt-1">
              <div className="h-3.5 w-3/4 animate-pulse rounded bg-surface-muted lg:bg-border motion-reduce:animate-none" />
              <div className="h-3 w-1/3 animate-pulse rounded bg-surface-muted lg:bg-border motion-reduce:animate-none" />
              <div className="mt-3 h-8 w-24 animate-pulse rounded-full bg-surface-muted lg:bg-border motion-reduce:animate-none" />
            </div>
          </li>
        ))}
      </ul>
      <div className={cn(pageBlock, "h-40 rounded-gallery max-lg:hidden")} />
    </div>
  );
}
