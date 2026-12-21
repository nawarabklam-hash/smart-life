"use client";

import { useTranslations } from "next-intl";
import { useFormState, useWatch, type UseFormReturn } from "react-hook-form";
import { ReceiptPicker } from "@/components/order/ReceiptPicker";
import { SypPrice } from "@/components/product/Price";
import { ApiImage } from "@/components/ui/ApiImage";
import { CopyButton } from "@/components/ui/CopyButton";
import { Notice } from "@/components/ui/Notice";
import type { Receipt } from "@/hooks/use-receipt";
import type { PaymentInfo, PaymentMethod, Syp } from "@/lib/api/types";
import type { CheckoutValues } from "../schemas";
import { ChoiceCard } from "./ChoiceCard";
import { useCheckoutError } from "./use-checkout-error";

/**
 * "Payment method" (owner's checkout spec, GET /checkout/payment-info): the enabled methods as cards.
 * Sham Cash opens its account details, the amount and the receipt upload under its card.
 */
export function PaymentSection({
  form,
  info,
  methods,
  total,
  receipt,
  receiptError,
  notice,
}: {
  form: UseFormReturn<CheckoutValues>;
  info: PaymentInfo;
  methods: PaymentMethod[];
  /** The quote's total, the amount to transfer (null until it is known). */
  total: Syp | null | undefined;
  receipt: Receipt;
  receiptError?: string;
  /** PAYMENT_METHOD_DISABLED from the server, shown as it comes. */
  notice?: string;
}) {
  const t = useTranslations("Checkout.payment");
  const fieldError = useCheckoutError();
  const chosen = useWatch({ control: form.control, name: "payment_method" });
  const error = useFormState({ control: form.control, name: "payment_method" }).errors.payment_method;

  return (
    <fieldset className="flex flex-col gap-2.5">
      <legend className="sr-only">{t("title")}</legend>
      {notice ? (
        <Notice tone="danger" size="md">
          {notice}
        </Notice>
      ) : null}
      {methods.includes("cod") ? (
        <ChoiceCard value="cod" title={t("cod")} description={t("codText")} {...form.register("payment_method")} />
      ) : null}
      {methods.includes("shamcash") && info.shamcash ? (
        <ChoiceCard value="shamcash" title={t("shamcash")} description={t("shamcashText")} {...form.register("payment_method")}>
          {chosen === "shamcash" ? (
            <ShamCashDetails account={info.shamcash} total={total} receipt={receipt} receiptError={receiptError} />
          ) : null}
        </ChoiceCard>
      ) : null}
      {error ? <p className="text-sm text-danger">{fieldError(error)}</p> : null}
    </fieldset>
  );
}

function ShamCashDetails({
  account,
  total,
  receipt,
  receiptError,
}: {
  account: NonNullable<PaymentInfo["shamcash"]>;
  total: Syp | null | undefined;
  receipt: Receipt;
  receiptError?: string;
}) {
  const t = useTranslations("Checkout.payment");

  return (
    <div className="flex flex-col gap-4 border-t border-border p-3.5">
      {total != null ? (
        <div className="flex items-baseline justify-between gap-3 text-sm">
          <span>{t("amount")}</span>
          <SypPrice value={total} className="text-base font-bold whitespace-nowrap" />
        </div>
      ) : null}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        {account.qr ? (
          <div className="size-36 shrink-0 self-center overflow-hidden rounded-xl border border-border bg-surface-qr p-1.5 sm:self-start">
            <ApiImage image={account.qr} alt={t("qr")} sizes="144px" className="size-full object-contain" />
          </div>
        ) : null}
        <dl className="flex min-w-0 flex-1 flex-col gap-3 text-sm">
          {account.account_number ? (
            <div>
              <dt className="text-fg-muted">{t("account")}</dt>
              <dd className="mt-1 flex items-center gap-2">
                <span className="min-w-0 truncate rounded-lg border border-border px-3 py-2 font-bold" dir="ltr">
                  {account.account_number}
                </span>
                <CopyButton text={account.account_number} label={t("copy")} copiedLabel={t("copied")} />
              </dd>
            </div>
          ) : null}
          {account.account_name ? (
            <div>
              <dt className="text-fg-muted">{t("accountName")}</dt>
              <dd className="mt-1 font-bold">{account.account_name}</dd>
            </div>
          ) : null}
        </dl>
      </div>
      {account.instructions ? <p className="text-[13px]/6 whitespace-pre-line">{account.instructions}</p> : null}
      <ReceiptPicker id="checkout-receipt" receipt={receipt} message={receiptError} />
    </div>
  );
}
