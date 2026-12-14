"use client";

import { useId, useState, useTransition } from "react";
import Link from "next/link";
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
import { storeFormSchema, storeFormToInput, storeToForm, type StoreForm, type StoreSettings } from "../schemas";
import { SettingsCard, failureStatus, useFieldMessage, type SaveStatus } from "./SettingsCard";

/** The server's field names to this form's: map.lat → lat, social.facebook stays as is. */
const formField = (field: string) => (field === "map.lat" ? "lat" : field === "map.lng" ? "lng" : field === "map" ? "lat" : field);

/**
 * Store information (SRS §6.12): the names and the logo. The contact information of the same group
 * (WhatsApp, phone, email, address, social links) is edited on the contact page (owner, 2026-12-14);
 * it still travels with this form unchanged, as PUT /admin/settings/store replaces the whole group.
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
    field: "name_ar" | "name_en",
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
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg bg-info-soft px-3 py-2.5 text-sm/6 text-info">
        {t("store.contactMoved")}
        <Link href="/admin/content/pages/contact" className="font-semibold underline underline-offset-2">
          {t("store.contactLink")}
        </Link>
      </p>
    </SettingsCard>
  );
}
