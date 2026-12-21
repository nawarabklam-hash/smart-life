"use client";

import { ChevronDown } from "lucide-react";
import { useTranslations } from "next-intl";
import { useId, useState } from "react";
import { useFormState, type UseFormReturn } from "react-hook-form";
import { TextAreaField, TextField } from "@/components/ui/Field";
import { buttonStyles } from "@/components/ui/button-styles";
import { cn } from "@/lib/utils";
import type { CheckoutValues } from "../schemas";
import { useCheckoutError } from "./use-checkout-error";

export type CouponState = {
  /** The code the summary is priced with (null: none). */
  applied: string | null;
  /** The server accepted it: the summary has the discount. */
  accepted: boolean;
  /** COUPON_INVALID's message, as the server sent it. */
  error?: string;
  apply: (code: string | null) => void;
};

/**
 * "Notes or a discount coupon" (owner's checkout spec), closed until opened. The coupon is checked
 * by the summary's quote: accepted shows "Coupon applied ✓", refused shows the server's message.
 * An approved trader sends no coupon (contract QuoteRequest), so for them the part is notes only.
 */
export function ExtrasSection({
  form,
  coupon,
  number,
  title,
}: {
  form: UseFormReturn<CheckoutValues>;
  /** null: no coupon for this account. */
  coupon: CouponState | null;
  number: number;
  title: string;
}) {
  const t = useTranslations("Checkout.extras");
  const fieldError = useCheckoutError();
  const panelId = useId();
  const { errors } = useFormState({ control: form.control });
  // Opens by itself when it holds something the customer should see.
  const [open, setOpen] = useState(Boolean(coupon?.applied || errors.notes || errors.preferred_place));
  const shown = open || Boolean(coupon?.error || errors.notes || errors.preferred_place);

  return (
    <div>
      <button
        type="button"
        aria-expanded={shown}
        aria-controls={panelId}
        onClick={() => setOpen(!shown)}
        className="flex min-h-11 w-full items-center justify-between gap-3 rounded-lg text-start text-base font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        <span className="flex items-center gap-2.5">
          <span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary text-sm text-on-primary" aria-hidden>
            {number}
          </span>
          {title}
        </span>
        <ChevronDown className={cn("size-5 shrink-0 text-fg-muted transition-transform", shown && "rotate-180")} aria-hidden />
      </button>
      <div id={panelId} hidden={!shown} className="mt-4 flex flex-col gap-4">
        {coupon ? <CouponField coupon={coupon} /> : null}
        <TextField
          label={t("place")}
          optionalLabel={t("optional")}
          maxLength={255}
          error={fieldError(errors.preferred_place)}
          {...form.register("preferred_place")}
        />
        <TextAreaField
          label={t("notes")}
          optionalLabel={t("optional")}
          maxLength={2000}
          error={fieldError(errors.notes)}
          {...form.register("notes")}
        />
      </div>
    </div>
  );
}

function CouponField({ coupon }: { coupon: CouponState }) {
  const t = useTranslations("Checkout.extras");
  const te = useTranslations("Checkout.errors");
  const [code, setCode] = useState(coupon.applied ?? "");
  const [empty, setEmpty] = useState(false);
  const inputId = useId();
  const messageId = `${inputId}-message`;
  const error = empty ? te("couponRequired") : coupon.error;

  const apply = () => {
    const trimmed = code.trim();
    setEmpty(!trimmed);
    if (trimmed) coupon.apply(trimmed);
  };

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={inputId} className="text-sm font-semibold text-fg">
        {t("coupon")}
      </label>
      <div className="flex gap-2">
        <input
          id={inputId}
          value={code}
          maxLength={40}
          autoComplete="off"
          dir="ltr"
          onChange={(event) => setCode(event.target.value)}
          onKeyDown={(event) => {
            // Enter applies the coupon, not the whole order.
            if (event.key === "Enter") {
              event.preventDefault();
              apply();
            }
          }}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || coupon.accepted ? messageId : undefined}
          className="h-11 min-w-0 flex-1 rounded-xl border border-fg-subtle bg-surface px-3 text-base text-fg placeholder:text-fg-subtle focus:border-primary focus:outline-2 focus:outline-primary/30 aria-invalid:border-danger"
        />
        <button type="button" onClick={apply} className={buttonStyles({ variant: "secondary", className: "shrink-0" })}>
          {t("apply")}
        </button>
      </div>
      {error ? (
        <p id={messageId} role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : coupon.accepted ? (
        <p id={messageId} role="status" className="flex flex-wrap items-center gap-x-3 text-sm font-semibold text-success">
          {t("applied")}
          <button
            type="button"
            onClick={() => {
              setCode("");
              coupon.apply(null);
            }}
            className="min-h-8 rounded-sm text-sm font-semibold text-fg-muted underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-primary"
          >
            {t("removeCoupon")}
          </button>
        </p>
      ) : null}
    </div>
  );
}
