"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { LoaderCircle, Store, User } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState, useTransition, type ChangeEvent } from "react";
import { useForm, useWatch } from "react-hook-form";
import { buttonStyles } from "@/components/ui/button-styles";
import { FormAlert, PasswordField, SelectField, TextField } from "@/components/ui/Field";
import { compressImage } from "@/lib/image-compress";
import { cn } from "@/lib/utils";
import { register as registerAccount } from "../actions";
import { useDistricts } from "../hooks";
import { emptyRegister, OTHER_DISTRICT, registerFormData, registerSchema, type RegisterInput } from "../schemas";
import { useFieldError } from "./use-field-error";

const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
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
  const [crImage, setCrImage] = useState<File | null>(null);
  const [crImageError, setCrImageError] = useState<string | undefined>();
  const [pending, startTransition] = useTransition();

  const form = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: emptyRegister,
  });
  const { errors } = form.formState;
  const [type, governorateId, district] = useWatch({
    control: form.control,
    name: ["type", "governorate_id", "district"],
  });
  const isTrader = type === "trader";
  const districts = useDistricts(isTrader && governorateId ? Number(governorateId) : undefined);

  const onImage = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    setCrImageError(undefined);
    if (file && !IMAGE_TYPES.includes(file.type)) {
      setCrImage(null);
      setCrImageError(t("errors.imageType"));
      event.target.value = "";
      return;
    }
    // Smaller before upload (phone connections); the server still checks the file.
    setCrImage(file ? await compressImage(file) : null);
  };

  const onSubmit = form.handleSubmit((values) => {
    setMessage(undefined);
    startTransition(async () => {
      const result = await registerAccount(registerFormData(values, locale, crImage), locale, next);
      if (!result) return; // signed up: the action redirected
      let shown = false;
      for (const [field, messages] of Object.entries(result.fieldErrors ?? {})) {
        const name = field === "district_id" ? "district" : field;
        if (formFields.has(name)) {
          form.setError(name as keyof RegisterInput, { type: "server", message: messages[0] }, { shouldFocus: !shown });
          shown = true;
        } else if (field === "cr_image") {
          setCrImageError(messages[0]);
          shown = true;
        }
      }
      if (!shown) setMessage(result.message);
    });
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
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
          <TextField label={t("fields.shopName")} autoComplete="organization" error={fieldError(errors.shop_name)} {...form.register("shop_name")} />
          <SelectField
            label={t("fields.governorate")}
            error={fieldError(errors.governorate_id)}
            {...form.register("governorate_id", {
              onChange: () => form.setValue("district", ""),
            })}
          >
            <option value="">{t("fields.choose")}</option>
            {governorates.map((governorate) => (
              <option key={governorate.id} value={governorate.id}>
                {governorate.name}
              </option>
            ))}
          </SelectField>
          {governorateId ? (
            <SelectField
              label={t("fields.district")}
              disabled={districts.isPending}
              error={fieldError(errors.district) ?? (districts.isError ? t("errors.generic") : undefined)}
              {...form.register("district")}
            >
              <option value="">{districts.isPending ? t("fields.loadingDistricts") : t("fields.choose")}</option>
              {districts.data?.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
              <option value={OTHER_DISTRICT}>{t("fields.otherDistrict")}</option>
            </SelectField>
          ) : null}
          {district === OTHER_DISTRICT ? (
            <TextField label={t("fields.districtOther")} error={fieldError(errors.district_other)} {...form.register("district_other")} />
          ) : null}
          <TextField label={t("fields.address")} autoComplete="street-address" error={fieldError(errors.address)} {...form.register("address")} />
          <TextField
            label={t("fields.crImage")}
            optionalLabel={t("fields.optional")}
            type="file"
            accept={IMAGE_TYPES.join(",")}
            hint={t("fields.crImageHint")}
            error={crImageError}
            onChange={onImage}
            className="h-auto py-2 text-sm file:me-3 file:rounded-full file:border-0 file:bg-surface-muted file:px-4 file:py-1.5 file:font-semibold file:text-fg"
          />
        </fieldset>
      ) : null}

      <button type="submit" disabled={pending} className={buttonStyles({ className: "w-full text-base" })}>
        {pending ? <LoaderCircle className="size-5 animate-spin motion-reduce:animate-none" aria-hidden /> : null}
        {pending ? t("register.submitting") : t("register.submit")}
      </button>
    </form>
  );
}
