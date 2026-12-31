"use client";

import { LoaderCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { SypPrice } from "@/components/product/Price";
import { buttonStyles } from "@/components/ui/button-styles";
import { card } from "@/components/ui/card-styles";
import { Notice } from "@/components/ui/Notice";
import type { Quote, Syp } from "@/lib/api/types";
import { cn } from "@/lib/utils";

/** What the summary can say before or instead of a quote. */
export type SummaryState =
  | { kind: "quote"; quote: Quote; updating: boolean }
  | { kind: "needAddress" }
  | { kind: "needPayment" }
  | { kind: "loading" }
  | { kind: "error"; message: string; retry?: () => void };

/**
 * "Order summary" (owner's checkout spec, POST /checkout/quote): items, delivery, discount, total
 * and the delivery days, all as the server sent them (CLAUDE.md: prices are never computed here).
 * Phones: the card under the parts and "Place order · total" in a bar fixed to the bottom.
 * Desktop: a sticky column with the button in it.
 */
export function OrderSummary({
  state,
  itemCount,
  cartSubtotal,
  governorate,
  priceChanged,
  submit,
}: {
  state: SummaryState;
  itemCount: number | null;
  /** Before the first quote: the cart's own subtotal. */
  cartSubtotal: Syp | null | undefined;
  governorate: string | null;
  priceChanged: boolean;
  submit: { sending: boolean; incomplete: boolean; blocked: boolean; message?: string };
}) {
  const t = useTranslations("Checkout.summary");
  const quote = state.kind === "quote" ? state.quote : null;

  return (
    <aside aria-labelledby="checkout-summary-title" className="mt-4 lg:sticky lg:top-42 lg:mt-0">
      <div className={cn(card, "p-4 lg:p-5 dark:bg-surface-card")}>
        <h2 id="checkout-summary-title" className="mb-3 text-base font-bold">
          {t("title")}
        </h2>
        {priceChanged ? (
          <Notice tone="warning" size="md" className="mb-3">
            <span role="alert">{t("priceChanged")}</span>
          </Notice>
        ) : null}

        <dl
          className={cn("flex flex-col gap-2.5 text-sm transition-opacity", state.kind === "quote" && state.updating && "opacity-60")}
          aria-busy={state.kind === "quote" && state.updating}
        >
          <Row label={t("items", { count: itemCount ?? 0 })}>
            <SypPrice value={quote ? quote.subtotal_syp : cartSubtotal} short className="whitespace-nowrap" />
          </Row>
          <Row label={governorate ? t("delivery", { governorate }) : t("deliveryPlain")}>
            {quote ? (
              <DeliveryFee quote={quote} />
            ) : state.kind === "needAddress" ? (
              <span className="text-[13px] text-fg-muted">{t("chooseGovernorate")}</span>
            ) : (
              <span className="text-fg-muted">—</span>
            )}
          </Row>
          {quote && Number(quote.discount_total) > 0 ? (
            <Row label={t("discount")}>
              <span className="text-success whitespace-nowrap" dir="ltr">
                −<SypPrice value={quote.discount_total_syp} short />
              </span>
            </Row>
          ) : null}
          <div className="mt-1 flex items-baseline justify-between gap-3 border-t border-border pt-3">
            <dt className="font-bold">{t("total")}</dt>
            <dd>
              {quote ? (
                <SypPrice value={quote.total_syp} short className="text-[15px] font-bold whitespace-nowrap" />
              ) : (
                <span className="text-fg-muted">—</span>
              )}
            </dd>
          </div>
        </dl>

        <SummaryNote state={state} />
      </div>

      <div data-phone-actions className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface px-4 pt-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom,0px))] lg:static lg:mt-4 lg:border-0 lg:bg-transparent lg:p-0">
        <div className="mx-auto max-w-lg lg:max-w-none">
          {submit.message ? (
            <p role="alert" className="mb-2 text-center text-sm text-danger">
              {submit.message}
            </p>
          ) : null}
          <button
            type="submit"
            disabled={submit.sending || submit.blocked}
            // Looks off until every required part is filled, yet a tap still shows what is missing.
            aria-disabled={submit.incomplete || undefined}
            // Off (owner, 2026-12-21): grey with muted text, never blue. While sending it stays blue with the spinner.
            className={buttonStyles({
              className: cn(
                "h-12 w-full text-base font-bold",
                (submit.incomplete || (submit.blocked && !submit.sending)) &&
                  "cursor-not-allowed bg-disabled text-on-disabled hover:bg-disabled disabled:pointer-events-auto disabled:opacity-100",
                submit.sending && "disabled:opacity-100",
              ),
            })}
          >
            {submit.sending ? <LoaderCircle className="size-5 animate-spin motion-reduce:animate-none" aria-hidden /> : null}
            <SubmitLabel sending={submit.sending} total={quote?.total_syp} />
          </button>
        </div>
      </div>
    </aside>
  );
}

function SubmitLabel({ sending, total }: { sending: boolean; total: Syp | null | undefined }) {
  const t = useTranslations("Checkout");
  if (sending) return t("sending");
  if (total == null) return t("submitPlain");
  return t.rich("submit", { total: () => <SypPrice value={total} short /> });
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt>{label}</dt>
      <dd className="text-end">{children}</dd>
    </div>
  );
}

/**
 * The contract's delivery fee: null "set by phone", "0.00" free (in green), else the pounds.
 * Reading the contract's own "0.00" marker, not comparing prices.
 */
function DeliveryFee({ quote }: { quote: Quote }) {
  const t = useTranslations("Checkout.summary");
  if (quote.delivery_fee == null) return <span className="text-fg-muted">{t("byPhone")}</span>;
  if (Number(quote.delivery_fee) === 0) return <span className="font-semibold text-success">{t("free")}</span>;
  return <SypPrice value={quote.delivery_fee_syp} short className="whitespace-nowrap" />;
}

/** Under the total: the delivery days, or what is still needed, or why there is no total. */
function SummaryNote({ state }: { state: SummaryState }) {
  const t = useTranslations("Checkout.summary");
  // No governorate yet: the delivery row already says so.
  if (state.kind === "needAddress") return null;
  if (state.kind === "needPayment") return <p className="mt-3 text-[13px] text-fg-muted">{t("choosePayment")}</p>;
  if (state.kind === "loading") {
    return (
      <p role="status" className="mt-3 flex items-center gap-2 text-[13px] text-fg-muted">
        <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" aria-hidden />
        {t("updating")}
      </p>
    );
  }
  if (state.kind === "error") {
    return (
      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px]">
        <p role="alert" className="text-danger">
          {state.message}
        </p>
        {state.retry ? (
          <button
            type="button"
            onClick={state.retry}
            className="min-h-8 rounded-sm font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-primary"
          >
            {t("retry")}
          </button>
        ) : null}
      </div>
    );
  }
  const { delivery_days_min: min, delivery_days_max: max } = state.quote;
  if (min == null && max == null) return null;
  const days = min != null && max != null && min !== max ? t("days", { min, max }) : t("daysOne", { count: (max ?? min) as number });
  return <p className="mt-3 text-[13px] text-fg-muted">{days}</p>;
}
