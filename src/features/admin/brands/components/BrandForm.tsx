"use client";

import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { CircleCheck, LoaderCircle } from "lucide-react";
import { CheckRow, FormGroup, formInputClass } from "@/components/admin/FormParts";
import { Button } from "@/components/admin/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/admin/ui/field";
import { Input } from "@/components/admin/ui/input";
import { Textarea } from "@/components/admin/ui/textarea";
import { ApiError } from "@/lib/api/errors";
import { cn } from "@/lib/utils";
import { ImageField } from "@/features/admin/uploads/components/ImageField";
import { useSaveBrand } from "../hooks";
import {
  brandFormSchema,
  brandToForm,
  emptyBrandForm,
  formToInput,
  isBrandFormField,
  type AdminBrand,
  type BrandForm as FormValues,
  type BrandFormField,
} from "../schemas";

/**
 * Create or edit a brand (SRS §6.6). New: POST, then the brand's page. Edit: PATCH with only the
 * fields that changed, then the page is refreshed from the server. The logo is uploaded when picked
 * and its path saved with the form. A 422 shows under its field; the server's message is shown as is.
 */
export function BrandForm({ brand }: { brand?: AdminBrand }) {
  const t = useTranslations("Brands.form");
  const router = useRouter();
  const save = useSaveBrand(brand?.id);
  const ids = useId();
  const [serverMessage, setServerMessage] = useState<string | undefined>();
  const [saved, setSaved] = useState(false);
  const [refreshing, startRefresh] = useTransition();

  const initial = brand ? brandToForm(brand) : emptyBrandForm;
  const form = useForm<FormValues>({ resolver: zodResolver(brandFormSchema), defaultValues: initial });
  const busy = save.isPending || refreshing;

  const message = (field: BrandFormField) => {
    const error = form.formState.errors[field];
    if (!error?.message) return undefined;
    return [{ message: error.type === "server" ? error.message : t(`error.${error.message}` as Parameters<typeof t>[0]) }];
  };
  const id = (field: BrandFormField) => `${ids}-${field}`;

  const submit = form.handleSubmit((values) => {
    setServerMessage(undefined);
    setSaved(false);
    if (brand && values.slug.trim() === "") {
      form.setError("slug", { type: "client", message: "slugRequired" }, { shouldFocus: true });
      return;
    }
    // New: every field. Edit: only what differs from the saved brand (a field typed back is not sent).
    const fields = (Object.keys(values) as BrandFormField[]).filter((key) => !brand || values[key] !== initial[key]);
    if (brand && fields.length === 0) {
      setSaved(true);
      return;
    }

    save.mutate(formToInput(values, fields), {
      onSuccess: (result) =>
        startRefresh(() => {
          if (!brand) {
            router.push(`/admin/brands/${result.id}`);
            return;
          }
          form.reset(brandToForm(result));
          setSaved(true);
          router.refresh();
        }),
      onError: (failure) => {
        const apiError = failure instanceof ApiError ? failure : new ApiError(0, null);
        let placed = false;
        for (const [field, messages] of Object.entries(apiError.fieldErrors)) {
          if (isBrandFormField(field) && messages[0]) {
            form.setError(field, { type: "server", message: messages[0] }, { shouldFocus: !placed });
            placed = true;
          }
        }
        if (placed) return;
        setServerMessage(apiError.message || t("error.generic"));
        // A lost session or a deleted brand: reloading shows the login or not-found page.
        if (apiError.status === 401 || apiError.status === 404) startRefresh(() => router.refresh());
      },
    });
  });

  const text = (field: BrandFormField, options: { ltr?: boolean; max: number }) => (
    <Field data-invalid={!!message(field)}>
      <FieldLabel htmlFor={id(field)}>{t(field)}</FieldLabel>
      <Input
        placeholder={t(`placeholder.${field}` as Parameters<typeof t>[0])}
        id={id(field)}
        dir={options.ltr ? "ltr" : undefined}
        autoComplete="off"
        maxLength={options.max}
        className={formInputClass}
        aria-invalid={!!message(field)}
        {...form.register(field)}
      />
      <FieldError errors={message(field)} />
    </Field>
  );

  const longText = (field: BrandFormField, options: { ltr?: boolean }) => (
    <Field data-invalid={!!message(field)}>
      <FieldLabel htmlFor={id(field)}>{t(field)}</FieldLabel>
      <Textarea
        placeholder={t(`placeholder.${field}` as Parameters<typeof t>[0])}
        id={id(field)}
        dir={options.ltr ? "ltr" : undefined}
        maxLength={500}
        rows={3}
        className="min-h-24 rounded-lg text-base md:text-base"
        aria-invalid={!!message(field)}
        {...form.register(field)}
      />
      <FieldError errors={message(field)} />
    </Field>
  );

  return (
    <form noValidate onSubmit={(event) => void submit(event)} className="grid gap-4">
      <FormGroup title={t("group.names")}>
        <div className="grid gap-4 sm:grid-cols-2">
          {text("name_ar", { max: 120 })}
          {text("name_en", { ltr: true, max: 120 })}
        </div>
        <Field data-invalid={!!message("slug")}>
          <FieldLabel htmlFor={id("slug")}>{t("slug")}</FieldLabel>
          <Input
            placeholder={t("placeholder.slug")}
            id={id("slug")}
            dir="ltr"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={140}
            className={cn(formInputClass, "font-mono")}
            aria-invalid={!!message("slug")}
            {...form.register("slug")}
          />
          <FieldDescription>{brand ? t("slugEditHint") : t("slugNewHint")}</FieldDescription>
          <FieldError errors={message("slug")} />
        </Field>
      </FormGroup>

      <FormGroup title={t("group.logo")}>
        <Controller
          control={form.control}
          name="logo_path"
          render={({ field }) => (
            <ImageField
              purpose="brand"
              label={t("logo_path")}
              hint={t("logoHint")}
              saved={brand?.logo_path && brand.logo ? { path: brand.logo_path, url: brand.logo.md } : null}
              value={field.value}
              onChange={field.onChange}
              error={message("logo_path")?.[0]?.message}
            />
          )}
        />
      </FormGroup>

      <FormGroup title={t("group.visibility")}>
        <Controller
          control={form.control}
          name="is_visible"
          render={({ field }) => (
            <CheckRow label={t("is_visible")} hint={t("visibleHint")} checked={field.value} onChange={field.onChange} />
          )}
        />
        <FieldError errors={message("is_visible")} />
      </FormGroup>

      <FormGroup title={t("group.seo")} hint={t("seoHint")}>
        <div className="grid gap-4 sm:grid-cols-2">
          {text("seo_title_ar", { max: 255 })}
          {text("seo_title_en", { ltr: true, max: 255 })}
          {longText("seo_desc_ar", {})}
          {longText("seo_desc_en", { ltr: true })}
        </div>
      </FormGroup>

      {serverMessage ? (
        <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2.5 text-sm/6 text-destructive">
          {serverMessage}
        </p>
      ) : null}
      {saved ? (
        <p role="status" className="flex items-center gap-2 rounded-lg bg-success-soft px-3 py-2.5 text-sm/6 font-medium text-success">
          <CircleCheck className="size-4.5 shrink-0" aria-hidden />
          {t("saved")}
        </p>
      ) : null}

      <div className="flex justify-end">
        <Button type="submit" disabled={busy} className="h-11 w-full rounded-lg px-5 text-[0.9375rem] sm:w-auto">
          {busy ? <LoaderCircle className="size-4.5 animate-spin" aria-hidden /> : null}
          {busy ? t("saving") : brand ? t("save") : t("create")}
        </Button>
      </div>
    </form>
  );
}
