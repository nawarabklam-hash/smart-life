"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { LoaderCircle } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { buttonStyles } from "@/components/ui/button-styles";
import { FormAlert, TextField } from "@/components/ui/Field";
import { applyAsTrader } from "../account-actions";
import { traderApplicationFormData, traderApplicationSchema, type TraderApplicationInput } from "../schemas";
import { applyServerErrors, ShopFields, useCrImage } from "./ShopFields";
import { useFieldError } from "./use-field-error";

const formFields = new Set(["phone", "shop_name", "governorate_id", "district", "district_other", "address"]);

/**
 * Apply to become a trader, or apply again after a rejection (POST /me/trader-application). The
 * phone is asked only when the account has none (contract). A rejected trader starts from the
 * details they sent last time. On success the page re-renders with the "under review" status.
 */
export function TraderApplicationForm({
  governorates,
  initial,
  accountPhone,
}: {
  governorates: { id: number; name: string }[];
  initial: Omit<TraderApplicationInput, "phone">;
  accountPhone: string | null;
}) {
  const t = useTranslations("Account.trader");
  const auth = useTranslations("Auth");
  const locale = useLocale();
  const fieldError = useFieldError();
  const crImage = useCrImage();
  const [message, setMessage] = useState<string | undefined>();
  const [pending, startTransition] = useTransition();
  const askPhone = !accountPhone;

  const form = useForm<TraderApplicationInput>({
    resolver: zodResolver(traderApplicationSchema),
    defaultValues: { ...initial, phone: accountPhone ?? "" },
  });

  const onSubmit = form.handleSubmit((values) => {
    setMessage(undefined);
    startTransition(async () => {
      const result = await applyAsTrader(traderApplicationFormData(values, crImage.file, askPhone), locale);
      if (!result || result.ok) return; // the page re-renders with the new status
      if (!applyServerErrors(form, result.fieldErrors, formFields, crImage.setError)) setMessage(result.message);
    });
  });

  return (
    <form method="post" onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      {message ? <FormAlert>{message}</FormAlert> : null}
      {askPhone ? (
        <TextField
          label={auth("fields.phone")}
          type="tel"
          dir="ltr"
          inputMode="tel"
          autoComplete="tel"
          hint={auth("fields.phoneHint")}
          error={fieldError(form.formState.errors.phone)}
          {...form.register("phone")}
        />
      ) : null}
      <ShopFields form={form} governorates={governorates} crImage={crImage} />
      <button type="submit" disabled={pending} className={buttonStyles({ className: "w-full sm:w-auto sm:self-start" })}>
        {pending ? <LoaderCircle className="size-5 animate-spin motion-reduce:animate-none" aria-hidden /> : null}
        {pending ? t("submitting") : t("submit")}
      </button>
    </form>
  );
}
