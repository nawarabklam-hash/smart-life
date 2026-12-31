"use client";

import { useMutation } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { CircleCheck, LoaderCircle } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { ReceiptPicker } from "@/components/order/ReceiptPicker";
import { buttonStyles } from "@/components/ui/button-styles";
import { FormAlert, TextAreaField, TextField } from "@/components/ui/Field";
import { useReceipt } from "@/hooks/use-receipt";
import { Link } from "@/i18n/navigation";
import { clientFetch } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";
import { links } from "@/lib/links";
import { PRODUCT_REQUEST_MAX, productRequestSchema, type ProductRequestInput } from "../schemas";
import { useFieldError } from "./use-field-error";

/**
 * Ask for a product the store does not have (owner, 2026-12-30): a photo, a few words, or both; the
 * phone only when the account has none. POST /product-requests through the store BFF, 429 after 5 a
 * day. `initial`: the words searched for, when it was opened from a search with no results.
 */
export function ProductRequestForm({ accountPhone, initial }: { accountPhone: string | null; initial: string }) {
  const t = useTranslations("Account.productRequest");
  const auth = useTranslations("Auth");
  const locale = useLocale() as "ar" | "en";
  const fieldError = useFieldError();
  const photo = useReceipt();
  const [message, setMessage] = useState<string>();
  const [photoError, setPhotoError] = useState<string>();
  const askPhone = !accountPhone;
  const form = useForm<ProductRequestInput>({
    resolver: zodResolver(productRequestSchema(askPhone)),
    defaultValues: { description: initial, phone: "" },
  });
  const send = useMutation({
    mutationFn: (body: FormData) => clientFetch<{ data: { id: number } }>({ bff: "/api/proxy", path: "/product-requests", method: "POST", body, locale }),
  });

  const onSubmit = form.handleSubmit((values) => {
    setMessage(undefined);
    setPhotoError(undefined);
    if (!photo.file && !values.description) {
      form.setError("description", { type: "server", message: t("empty") }, { shouldFocus: true });
      return;
    }
    const body = new FormData();
    if (photo.file) body.append("image", photo.file);
    if (values.description) body.append("description", values.description);
    if (askPhone) body.append("phone", values.phone);
    send.mutate(body, {
      onError: (failure) => {
        const error = failure instanceof ApiError ? failure : new ApiError(0, null);
        let placed = false;
        for (const [field, [text]] of Object.entries(error.fieldErrors)) {
          if (!text) continue;
          if (field === "image") setPhotoError(text);
          else if (field === "description" || (field === "phone" && askPhone)) form.setError(field, { type: "server", message: text });
          else continue;
          placed = true;
        }
        if (!placed) setMessage(error.status === 429 ? t("throttled") : error.message || auth("errors.generic"));
      },
    });
  });

  if (send.isSuccess) {
    return (
      <div role="status" className="flex flex-col items-center gap-2 py-6 text-center">
        <CircleCheck className="size-12 text-success" aria-hidden />
        <p className="text-lg font-bold">{t("sentTitle")}</p>
        <p className="text-sm/6 text-fg-muted">{t("sentText")}</p>
        <div className="mt-4 flex flex-wrap justify-center gap-3">
          <Link href={links.products()} className={buttonStyles({})}>
            {t("browse")}
          </Link>
          <button
            type="button"
            onClick={() => {
              photo.clear();
              form.reset({ description: "", phone: "" });
              send.reset();
            }}
            className={buttonStyles({ variant: "secondary" })}
          >
            {t("another")}
          </button>
        </div>
      </div>
    );
  }

  return (
    <form method="post" onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      {message ? <FormAlert>{message}</FormAlert> : null}
      <div>
        <p className="mb-1.5 text-sm font-semibold">{t("photo")}</p>
        <ReceiptPicker id="product-request-photo" texts="ProductPhoto" receipt={photo} message={photoError} />
      </div>
      <TextAreaField
        label={t("description")}
        placeholder={t("placeholder")}
        maxLength={PRODUCT_REQUEST_MAX}
        dir="auto"
        error={fieldError(form.formState.errors.description)}
        {...form.register("description")}
      />
      {askPhone ? (
        <TextField
          label={auth("fields.phone")}
          type="tel"
          dir="ltr"
          inputMode="tel"
          autoComplete="tel"
          hint={t("phoneHint")}
          error={fieldError(form.formState.errors.phone)}
          {...form.register("phone")}
        />
      ) : (
        <p className="text-sm text-fg-muted">
          {t.rich("contactOn", { phone: () => <bdi dir="ltr" className="font-semibold text-fg">{accountPhone}</bdi> })}
        </p>
      )}
      <button type="submit" disabled={send.isPending} className={buttonStyles({ className: "w-full sm:w-auto sm:self-start" })}>
        {send.isPending ? <LoaderCircle className="size-5 animate-spin motion-reduce:animate-none" aria-hidden /> : null}
        {send.isPending ? t("submitting") : t("submit")}
      </button>
    </form>
  );
}
