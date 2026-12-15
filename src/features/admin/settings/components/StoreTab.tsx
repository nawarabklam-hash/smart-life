"use client";

import { useId, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Controller, useForm, useWatch, type FieldPath } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { Info, TriangleAlert } from "lucide-react";
import { formInputClass } from "@/components/admin/FormParts";
import { SaveBar, type SaveStatus } from "@/components/admin/SaveBar";
import { Field, FieldError, FieldLabel } from "@/components/admin/ui/field";
import { Input } from "@/components/admin/ui/input";
import { ImageField } from "@/features/admin/uploads/components/ImageField";
import { useSaveStore } from "../hooks";
import { storeFormSchema, storeFormToInput, storeToForm, type StoreForm, type StoreSettings } from "../schemas";
import { failureText, useFieldMessage } from "./field-messages";
import { PlainCard, useSettingsTab } from "./SettingsWorkspace";

/** The server's field names to this form's: map.lat → lat, social.facebook stays as is. */
const formField = (field: string) => (field === "map.lat" ? "lat" : field === "map.lng" ? "lng" : field === "map" ? "lat" : field);

/** Any Arabic letter: an Arabic name typed in Latin letters gets a small warning. */
const arabicLetter = /[؀-ۿ]/;

/**
 * "Store information" (SRS §6.12): the names and the logo, with the logo shown on the store's light
 * header and dark footer. The contact information of the same group lives on the contact page
 * (owner, 2026-12-14); it still travels with this form unchanged, as PUT replaces the whole group.
 */
export function StoreTab({ store }: { store: StoreSettings }) {
  const t = useTranslations("Settings");
  const router = useRouter();
  const ids = useId();
  const save = useSaveStore();
  const [status, setStatus] = useState<SaveStatus>();
  const [refreshing, startRefresh] = useTransition();
  const [logoSrc, setLogoSrc] = useState<string | undefined>(store.logo_url ?? undefined);
  const fieldMessage = useFieldMessage();
  const form = useForm<StoreForm>({ resolver: zodResolver(storeFormSchema), defaultValues: storeToForm(store) });
  const errors = form.formState.errors;
  const nameAr = useWatch({ control: form.control, name: "name_ar" });
  const busy = save.isPending || refreshing;

  const saveNow = () =>
    new Promise<boolean>((resolve) => {
      setStatus(undefined);
      void form.handleSubmit(
        async (values) => {
          try {
            const saved = await save.mutateAsync(storeFormToInput(values));
            form.reset(storeToForm(saved));
            setStatus({ kind: "saved", text: t("common.saved") });
            startRefresh(() => router.refresh());
            resolve(true);
          } catch (failure) {
            const text = failureText(failure, t("common.error"), (field, message) => {
              const target = formField(field);
              if (!(target in values) && !target.startsWith("social.")) return false;
              form.setError(target as FieldPath<StoreForm>, { type: "server", message });
              return true;
            });
            if (text) setStatus({ kind: "error", text });
            resolve(false);
          }
        },
        () => resolve(false),
      )();
    });

  useSettingsTab({ dirty: form.formState.isDirty, save: saveNow });

  const text = (field: "name_ar" | "name_en", ltr = false) => {
    const error = fieldMessage(errors[field]);
    return (
      <Field data-invalid={!!error}>
        <FieldLabel htmlFor={`${ids}-${field}`}>{t(`store.${field}`)}</FieldLabel>
        <Input
          placeholder={t(`store.placeholder.${field}`)}
          id={`${ids}-${field}`}
          dir={ltr ? "ltr" : undefined}
          autoComplete="off"
          maxLength={120}
          className={formInputClass}
          aria-invalid={!!error}
          {...form.register(field)}
        />
        {field === "name_ar" && nameAr.trim() !== "" && !arabicLetter.test(nameAr) ? (
          <p className="flex items-center gap-1.5 text-xs font-medium text-warning">
            <TriangleAlert className="size-3.5 shrink-0" aria-hidden />
            {t("store.latinName")}
          </p>
        ) : null}
        <FieldError errors={error} />
      </Field>
    );
  };

  return (
    <form
      noValidate
      className="grid gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (!busy) void saveNow();
      }}
    >
      <PlainCard title={t("store.namesTitle")} hint={t("store.hint")}>
        <div className="grid gap-4 sm:grid-cols-2">
          {text("name_ar")}
          {text("name_en", true)}
        </div>
      </PlainCard>

      <PlainCard title={t("store.logo")} hint={t("store.logoHint")}>
        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start">
          <Controller
            control={form.control}
            name="logo_path"
            render={({ field }) => (
              <ImageField
                purpose="store_logo"
                label={t("store.logo")}
                saved={store.logo_path && store.logo_url ? { path: store.logo_path, url: store.logo_url } : null}
                value={field.value}
                onChange={field.onChange}
                onSrc={setLogoSrc}
                error={errors.logo_path?.message}
              />
            )}
          />
          {logoSrc ? (
            <div className="flex gap-3">
              <LogoPreview src={logoSrc} label={t("store.onHeader")} dark={false} />
              <LogoPreview src={logoSrc} label={t("store.onFooter")} dark />
            </div>
          ) : null}
        </div>
      </PlainCard>

      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg bg-info-soft px-3 py-2.5 text-sm/6 text-info">
        <Info className="size-4 shrink-0" aria-hidden />
        {t("store.contactMoved")}
        <Link href="/admin/content/pages/contact" className="font-semibold underline underline-offset-2">
          {t("store.contactLink")}
        </Link>
      </p>

      <SaveBar pinned dirty={form.formState.isDirty} busy={busy} status={status} submitLabel={t("common.save")} onUndo={() => form.reset()} />
    </form>
  );
}

/** The logo on the store's light header and its dark footer (96px). */
function LogoPreview({ src, label, dark }: { src: string; label: string; dark: boolean }) {
  return (
    <figure className="grid justify-items-center gap-1.5">
      <span className={`flex size-24 items-center justify-center rounded-lg p-2 ring-1 ring-line ${dark ? "bg-navy" : "bg-white"}`}>
        {/* A preview of the uploaded file (blob or signed URL): not a page image. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt="" className="max-h-full max-w-full object-contain" />
      </span>
      <figcaption className="text-xs text-soft-foreground">{label}</figcaption>
    </figure>
  );
}
