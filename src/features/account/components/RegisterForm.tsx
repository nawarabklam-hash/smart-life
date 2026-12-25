"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { LoaderCircle, Store, User } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { useForm, useWatch } from "react-hook-form";
import { buttonStyles } from "@/components/ui/button-styles";
import { FormAlert, PasswordField, TextField } from "@/components/ui/Field";
import { openFresh } from "@/lib/open-fresh";
import { cn } from "@/lib/utils";
import { register as registerAccount } from "../actions";
import { emptyRegister, registerFormData, registerSchema, type RegisterInput } from "../schemas";
import { applyServerErrors, ShopFields, useCrImage } from "./ShopFields";
import { useFieldError } from "./use-field-error";
const formFields = new Set<string>(Object.keys(emptyRegister));

/**
 * One sign-up form for both account types (owner, 2026-12-17): a choice on top, and the shop
 * fields appear for a trader. Governorates come from the server page (cached, `for=signup`), the
 * districts of the chosen one through the store BFF.
 */
export function RegisterForm({ governorates, next }: { governorates: { id: number; name: string }[]; next: string }) {
  const t = useTranslations("Auth");
  const locale = useLocale();
  const fieldError = useFieldError();
  const [message, setMessage] = useState<string | undefined>();
  const crImage = useCrImage();
  const [pending, startTransition] = useTransition();

  const form = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: emptyRegister,
  });
  const { errors } = form.formState;
  const type = useWatch({ control: form.control, name: "type" });
  const isTrader = type === "trader";

  const onSubmit = form.handleSubmit((values) => {
    setMessage(undefined);
    startTransition(async () => {
      const result = await registerAccount(registerFormData(values, locale, crImage.file), locale, next);
      if (result.goTo) return openFresh(result.goTo);
      const shown = applyServerErrors(form, result.fieldErrors, formFields, crImage.setError);
      if (!shown) setMessage(result.message);
    });
  });

  return (
    <form method="post" onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      {message ? <FormAlert>{message}</FormAlert> : null}

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1.5 text-sm font-semibold text-fg">{t("register.typeLabel")}</legend>
        <div className="grid grid-cols-2 gap-3">
          {(["customer", "trader"] as const).map((value) => {
            const Icon = value === "trader" ? Store : User;
            return (
              <label
                key={value}
                className={cn(
                  "flex cursor-pointer flex-col gap-1 rounded-xl border p-3 has-focus-visible:outline-2 has-focus-visible:outline-primary",
                  type === value ? "border-primary bg-brand-soft text-primary-on-soft" : "border-border hover:bg-surface-muted",
                )}
              >
                <input type="radio" value={value} className="sr-only" {...form.register("type")} />
                <span className="flex items-center gap-2 font-bold">
                  <Icon className="size-5" aria-hidden />
                  {t(`register.${value}`)}
                </span>
                <span className={cn("text-xs/5", type === value ? "" : "text-fg-muted")}>{t(`register.${value}Hint`)}</span>
              </label>
            );
          })}
        </div>
        {isTrader ? <p className="text-sm text-fg-muted">{t("register.traderNote")}</p> : null}
      </fieldset>

      <TextField label={t("fields.name")} autoComplete="name" error={fieldError(errors.name)} {...form.register("name")} />
      <TextField
        label={t("fields.email")}
        type="email"
        dir="ltr"
        inputMode="email"
        autoComplete="email"
        error={fieldError(errors.email)}
        {...form.register("email")}
      />
      <PasswordField
        label={t("fields.password")}
        autoComplete="new-password"
        hint={t("fields.passwordHint")}
        showLabel={t("fields.showPassword")}
        hideLabel={t("fields.hidePassword")}
        error={fieldError(errors.password)}
        {...form.register("password")}
      />
      <TextField
        label={t("fields.phone")}
        optionalLabel={isTrader ? undefined : t("fields.optional")}
        type="tel"
        dir="ltr"
        inputMode="tel"
        autoComplete="tel"
        hint={t("fields.phoneHint")}
        error={fieldError(errors.phone)}
        {...form.register("phone")}
      />

      {isTrader ? (
        <fieldset className="flex flex-col gap-5 border-t border-border pt-5">
          <legend className="sr-only">{t("register.shopSection")}</legend>
          <p aria-hidden className="-mt-1 font-bold text-fg">
            {t("register.shopSection")}
          </p>
          <ShopFields form={form} governorates={governorates} crImage={crImage} />
        </fieldset>
      ) : null}

      <button type="submit" disabled={pending} className={buttonStyles({ className: "w-full text-base" })}>
        {pending ? <LoaderCircle className="size-5 animate-spin motion-reduce:animate-none" aria-hidden /> : null}
        {pending ? t("register.submitting") : t("register.submit")}
      </button>
    </form>
  );
}
