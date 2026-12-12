"use client";

import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm, type FieldPath } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { Store } from "lucide-react";
import { formInputClass } from "@/components/admin/FormParts";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/admin/ui/field";
import { Input } from "@/components/admin/ui/input";
import { ImageField } from "@/features/admin/uploads/components/ImageField";
import { useSaveStore } from "../hooks";
import { socialNetworks, storeFormSchema, storeFormToInput, storeToForm, type StoreForm, type StoreSettings } from "../schemas";
import { SettingsCard, failureStatus, useFieldMessage, type SaveStatus } from "./SettingsCard";

/** The server's field names to this form's: map.lat → lat, social.facebook stays as is. */
const formField = (field: string) => (field === "map.lat" ? "lat" : field === "map.lng" ? "lng" : field === "map" ? "lat" : field);

/**
 * Store information (SRS §6.12): names, logo, WhatsApp and phone, address, the reply-to email, the
 * shop's place on the map and the social links. Saved whole with PUT /admin/settings/store.
 */
export function StoreSettingsForm({ store }: { store: StoreSettings }) {
  const t = useTranslations("Settings");
  const router = useRouter();
  const ids = useId();
  const id = (field: string) => `${ids}-${field}`;
  const save = useSaveStore();
  const [status, setStatus] = useState<SaveStatus>();
  const [refreshing, startRefresh] = useTransition();
  const fieldMessage = useFieldMessage();
  const form = useForm<StoreForm>({ resolver: zodResolver(storeFormSchema), defaultValues: storeToForm(store) });
  const errors = form.formState.errors;

  const submit = form.handleSubmit((values) => {
    setStatus(undefined);
    save.mutate(storeFormToInput(values), {
      onSuccess: (saved) => {
        form.reset(storeToForm(saved));
        setStatus({ kind: "saved" });
        startRefresh(() => router.refresh());
      },
      onError: (failure) =>
        setStatus(
          failureStatus(failure, t("common.error"), (field, message) => {
            const target = formField(field);
            if (!(target in values) && !target.startsWith("social.")) return false;
            form.setError(target as FieldPath<StoreForm>, { type: "server", message });
            return true;
          }),
        ),
    });
  });

  const text = (
    field: "name_ar" | "name_en" | "whatsapp" | "phone" | "email" | "address_ar" | "address_en" | "lat" | "lng",
    options: { ltr?: boolean; maxLength?: number; hint?: string; inputMode?: "numeric" | "decimal" | "email" | "tel"; label?: string } = {},
  ) => {
    const error = fieldMessage(errors[field]);
    return (
      <Field data-invalid={!!error}>
        <FieldLabel htmlFor={id(field)}>{options.label ?? t(`store.${field}`)}</FieldLabel>
        <Input
          placeholder={t(`store.placeholder.${field}` as Parameters<typeof t>[0])}
          id={id(field)}
          dir={options.ltr ? "ltr" : undefined}
          inputMode={options.inputMode}
          autoComplete="off"
          maxLength={options.maxLength}
          className={formInputClass}
          aria-invalid={!!error}
          {...form.register(field)}
        />
        {options.hint ? <FieldDescription>{options.hint}</FieldDescription> : null}
        <FieldError errors={error} />
      </Field>
    );
  };

  return (
    <SettingsCard
      id="store"
      title={t("sections.store")}
      hint={t("store.hint")}
      icon={Store}
      busy={save.isPending || refreshing}
      status={status}
      onSubmit={() => void submit()}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {text("name_ar", { maxLength: 120 })}
        {text("name_en", { ltr: true, maxLength: 120 })}
      </div>
      <Controller
        control={form.control}
        name="logo_path"
        render={({ field }) => (
          <ImageField
            purpose="store_logo"
            label={t("store.logo")}
            hint={t("store.logoHint")}
            saved={store.logo_path && store.logo_url ? { path: store.logo_path, url: store.logo_url } : null}
            value={field.value}
            onChange={field.onChange}
            error={errors.logo_path?.message}
          />
        )}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        {text("whatsapp", { ltr: true, inputMode: "numeric", maxLength: 15, hint: t("store.whatsappHint") })}
        {text("phone", { ltr: true, inputMode: "tel", maxLength: 30 })}
      </div>
      {text("email", { ltr: true, inputMode: "email", maxLength: 190, hint: t("store.emailHint") })}
      <div className="grid gap-4 sm:grid-cols-2">
        {text("address_ar", { maxLength: 255 })}
        {text("address_en", { ltr: true, maxLength: 255 })}
      </div>
      <fieldset className="grid gap-2">
        <legend className="mb-2 text-sm font-medium">{t("store.map")}</legend>
        <div className="grid grid-cols-2 gap-4">
          {text("lat", { ltr: true, inputMode: "decimal", label: t("store.lat") })}
          {text("lng", { ltr: true, inputMode: "decimal", label: t("store.lng") })}
        </div>
        <p className="text-sm text-soft-foreground">{t("store.mapHint")}</p>
      </fieldset>
      <fieldset className="grid gap-3">
        <legend className="mb-1 text-sm font-medium">{t("store.social")}</legend>
        <p className="-mt-1 text-sm text-soft-foreground">{t("store.socialHint")}</p>
        <div className="grid gap-4 sm:grid-cols-2">
          {socialNetworks.map((network) => {
            const error = fieldMessage(errors.social?.[network]);
            return (
              <Field key={network} data-invalid={!!error}>
                <FieldLabel htmlFor={id(network)}>{t(`store.networks.${network}`)}</FieldLabel>
                <Input
                  id={id(network)}
                  dir="ltr"
                  type="url"
                  inputMode="url"
                  autoComplete="off"
                  maxLength={255}
                  placeholder="https://"
                  className={formInputClass}
                  aria-invalid={!!error}
                  {...form.register(`social.${network}`)}
                />
                <FieldError errors={error} />
              </Field>
            );
          })}
        </div>
      </fieldset>
    </SettingsCard>
  );
}
