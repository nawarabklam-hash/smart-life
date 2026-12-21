"use client";

import { Check, Copy, ImageUp } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { useFormState, useWatch, type UseFormReturn } from "react-hook-form";
import { SypPrice } from "@/components/product/Price";
import { ApiImage } from "@/components/ui/ApiImage";
import { FullscreenDialog } from "@/components/ui/FullscreenDialog";
import { Notice } from "@/components/ui/Notice";
import type { PaymentInfo, PaymentMethod, Syp } from "@/lib/api/types";
import { compressImage } from "@/lib/image-compress";
import { RECEIPT_MAX_BYTES, RECEIPT_TYPES, type CheckoutValues } from "../schemas";
import { ChoiceCard } from "./ChoiceCard";
import { useCheckoutError } from "./use-checkout-error";

/**
 * The Sham Cash receipt, kept in memory only (owner's checkout spec: nothing about the payment is
 * stored on the device). Type checked, made smaller for the upload, then checked against the
 * contract's 5 MB. `preview` is an object URL, released when it changes or the page closes.
 */
export function useReceipt() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [problem, setProblem] = useState<"receiptType" | "receiptSize" | null>(null);

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  const pick = async (picked: File) => {
    if (!RECEIPT_TYPES.includes(picked.type)) {
      setProblem("receiptType");
      return;
    }
    const smaller = await compressImage(picked);
    if (smaller.size > RECEIPT_MAX_BYTES) {
      setProblem("receiptSize");
      return;
    }
    setProblem(null);
    setFile(smaller);
    setPreview(URL.createObjectURL(smaller));
  };

  const clear = () => {
    setFile(null);
    setPreview(null);
    setProblem(null);
  };

  return { file, preview, problem, pick, clear };
}

export type Receipt = ReturnType<typeof useReceipt>;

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
  const te = useTranslations("Checkout.errors");
  const message = receipt.problem ? te(receipt.problem) : receiptError;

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
                <CopyButton text={account.account_number} />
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
      <ReceiptPicker receipt={receipt} message={message} />
    </div>
  );
}

/** "Copy", then "Copied ✓" for two seconds. */
function CopyButton({ text }: { text: string }) {
  const t = useTranslations("Checkout.payment");
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // No clipboard (an old browser, or permission refused): the number stays there to select by hand.
    }
  };
  return (
    <button
      type="button"
      onClick={copy}
      aria-live="polite"
      className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full border border-border bg-surface px-3 text-[13px] font-bold hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      {copied ? <Check className="size-4 text-success" aria-hidden /> : <Copy className="size-4" aria-hidden />}
      {copied ? t("copied") : t("copy")}
    </button>
  );
}

/**
 * The dashed upload area; once a photo is picked, its thumbnail (56px, owner's spec) with "Change"
 * and "Remove". A press on the thumbnail shows the photo full screen.
 */
function ReceiptPicker({ receipt, message }: { receipt: Receipt; message?: string }) {
  const t = useTranslations("Checkout.payment");
  const input = useRef<HTMLInputElement>(null);
  const [viewing, setViewing] = useState(false);
  const messageId = "checkout-receipt-message";

  const onChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const picked = event.target.files?.[0];
    event.target.value = "";
    if (picked) await receipt.pick(picked);
  };

  return (
    <div className="flex flex-col gap-1.5">
      <input
        ref={input}
        id="checkout-receipt"
        type="file"
        accept={RECEIPT_TYPES.join(",")}
        onChange={onChange}
        aria-invalid={message ? true : undefined}
        aria-describedby={messageId}
        className="peer sr-only"
      />
      {receipt.preview ? (
        <div className="flex items-center gap-3 rounded-xl border border-border p-2.5">
          <button
            type="button"
            onClick={() => setViewing(true)}
            aria-label={t("open")}
            className="size-14 shrink-0 overflow-hidden rounded-lg border border-control-border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            {/* A local object URL of the customer's own photo: next/image cannot load it. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={receipt.preview} alt="" className="size-full object-cover" />
          </button>
          <FullscreenDialog open={viewing} onOpenChange={setViewing} title={t("preview")} closeLabel={t("close")}>
            <div className="grid min-h-0 flex-1 place-items-center p-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={receipt.preview} alt={t("preview")} className="max-h-full max-w-full object-contain" />
            </div>
          </FullscreenDialog>
          <span className="min-w-0 flex-1 text-sm font-semibold">{t("receipt")}</span>
          <button
            type="button"
            onClick={() => input.current?.click()}
            className="min-h-10 rounded-full px-3 text-[13px] font-bold text-primary hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-primary"
          >
            {t("change")}
          </button>
          <button
            type="button"
            onClick={receipt.clear}
            className="min-h-10 rounded-full px-3 text-[13px] font-bold text-danger hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-primary"
          >
            {t("remove")}
          </button>
        </div>
      ) : (
        <label
          htmlFor="checkout-receipt"
          className="flex cursor-pointer flex-col items-center gap-1.5 rounded-xl border-2 border-dashed border-fg-subtle px-4 py-6 text-center hover:border-primary peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary"
        >
          <ImageUp className="size-7 text-primary" aria-hidden />
          <span className="text-sm font-bold">{t("upload")}</span>
        </label>
      )}
      <p id={messageId} role={message ? "alert" : undefined} className={message ? "text-sm text-danger" : "text-sm text-fg-muted"}>
        {message ?? t("uploadHint")}
      </p>
    </div>
  );
}
