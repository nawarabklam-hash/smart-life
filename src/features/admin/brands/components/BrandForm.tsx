"use client";

import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { ChevronDown } from "lucide-react";
import { Counter, FormGroup, Required, SEO_DESC_LIMIT, SEO_TITLE_LIMIT, formInputClass } from "@/components/admin/FormParts";
import { SaveBar, type SaveStatus } from "@/components/admin/SaveBar";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/admin/ui/field";
import { Input } from "@/components/admin/ui/input";
import { Switch } from "@/components/admin/ui/switch";
import { Textarea } from "@/components/admin/ui/textarea";
import { ImageField } from "@/features/admin/uploads/components/ImageField";
import { useLeaveWarning } from "@/hooks/use-leave-warning";
import { ApiError } from "@/lib/api/errors";
import { slugFrom } from "@/lib/slug";
import { cn } from "@/lib/utils";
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

/** The backend's slug length limit for a brand. */
const SLUG_MAX = 140;

/**
 * Create or edit a brand (SRS §6.6), owner's design, laid out like the category form: names and link
 * (the link follows the English name on a new brand, with the store address under it), the logo with
 * previews on white and on dark, the store switch, SEO folded with length counters, and the save bar
 * fixed at the bottom. The browser asks before leaving with unsaved changes.
 * New: POST, then the brand's page. Edit: PATCH with only the fields that changed. The logo is uploaded
 * when picked and its path saved with the form. A 422 shows under its field; the server's message as is.
 */
export function BrandForm({ brand, siteUrl }: { brand?: AdminBrand; siteUrl: string }) {
  const t = useTranslations("Brands.form");
  const router = useRouter();
  const save = useSaveBrand(brand?.id);
  const ids = useId();
  const [serverMessage, setServerMessage] = useState<string | undefined>();
  const [saved, setSaved] = useState(false);
  const [refreshing, startRefresh] = useTransition();
  const [slugTouched, setSlugTouched] = useState(false);
  const [seoOpen, setSeoOpen] = useState(false);

  const initial = brand ? brandToForm(brand) : emptyBrandForm;
  const form = useForm<FormValues>({ resolver: zodResolver(brandFormSchema), defaultValues: initial });
  const busy = save.isPending || refreshing;
  const dirty = form.formState.isDirty;
  useLeaveWarning(dirty && !busy);

  const message = (field: BrandFormField) => {
    const error = form.formState.errors[field];
    if (!error?.message) return undefined;
    return [{ message: error.type === "server" ? error.message : t(`error.${error.message}` as Parameters<typeof t>[0]) }];
  };
  const id = (field: BrandFormField) => `${ids}-${field}`;

  const submit = form.handleSubmit(
    (values) => {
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
              if (field.startsWith("seo_")) setSeoOpen(true);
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
    },
    (errors) => {
      // A wrong SEO field opens its folded section.
      if (Object.keys(errors).some((key) => key.startsWith("seo_"))) setSeoOpen(true);
    },
  );

  const watched = useWatch({ control: form.control });
  const slugValue = watched.slug?.trim() || slugFrom(watched.name_en ?? "", SLUG_MAX) || "…";
  // The store's brand page (TD §8.1: /{locale}/b/{slug}).
  const storeUrl = `${siteUrl.replace(/\/+$/, "")}/ar/b/${slugValue}`;

  const status: SaveStatus = serverMessage
    ? { kind: "error", text: serverMessage }
    : saved && !dirty
      ? { kind: "saved", text: t("saved") }
      : undefined;

  const text = (field: BrandFormField, options: { ltr?: boolean; max: number; required?: boolean; limit?: number }) => (
    <Field data-invalid={!!message(field)}>
      <FieldLabel htmlFor={id(field)}>
        {t(field)}
        {options.required ? <Required /> : null}
      </FieldLabel>
      <Input
        placeholder={t(`placeholder.${field}` as Parameters<typeof t>[0])}
        id={id(field)}
        dir={options.ltr ? "ltr" : undefined}
        autoComplete="off"
        maxLength={options.max}
        className={cn(formInputClass, options.ltr && "ph-arabic")}
        aria-invalid={!!message(field)}
        aria-required={options.required || undefined}
        {...form.register(field, {
          // New brand: the link follows the English name until it is typed by hand.
          onChange:
            field === "name_en" && !brand && !slugTouched
              ? (event) => form.setValue("slug", slugFrom(event.target.value, SLUG_MAX), { shouldDirty: true })
              : undefined,
        })}
      />
      {options.limit ? <Counter value={String(watched[field] ?? "")} limit={options.limit} /> : null}
      <FieldError errors={message(field)} />
    </Field>
  );

  const longText = (field: BrandFormField, options: { ltr?: boolean; limit: number }) => (
    <Field data-invalid={!!message(field)}>
      <FieldLabel htmlFor={id(field)}>{t(field)}</FieldLabel>
      <Textarea
        placeholder={t(`placeholder.${field}` as Parameters<typeof t>[0])}
        id={id(field)}
        dir={options.ltr ? "ltr" : undefined}
        maxLength={500}
        rows={3}
        className={cn("min-h-24 rounded-lg text-base md:text-base", options.ltr && "ph-arabic")}
        aria-invalid={!!message(field)}
        {...form.register(field)}
      />
      <Counter value={String(watched[field] ?? "")} limit={options.limit} />
      <FieldError errors={message(field)} />
    </Field>
  );

  return (
    <form noValidate onSubmit={(event) => void submit(event)} className="grid gap-4">
      <FormGroup title={t("group.names")}>
        <div className="grid gap-4 sm:grid-cols-2">
          {text("name_ar", { max: 120, required: true })}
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
            maxLength={SLUG_MAX}
            className={cn(formInputClass, "ph-arabic")}
            aria-invalid={!!message("slug")}
            {...form.register("slug", { onChange: () => setSlugTouched(true) })}
          />
          <FieldDescription>
            <bdi dir="ltr" className="break-all">
              {storeUrl}
            </bdi>
          </FieldDescription>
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
              backdrops
              pasteAnywhere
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
            <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2 ring-1 ring-foreground/10">
              <span className="grid gap-0.5">
                <span className="text-[0.9375rem] font-medium">{t("is_visible")}</span>
                <span className="text-[0.8125rem] text-soft-foreground">{t("visibleHint")}</span>
              </span>
              <span className="flex shrink-0 items-center gap-2 text-sm">
                <span className={field.value ? "font-medium" : "text-soft-foreground"}>{field.value ? t("visibleOn") : t("visibleOff")}</span>
                <Switch checked={field.value} onCheckedChange={field.onChange} aria-label={t("is_visible")} />
              </span>
            </label>
          )}
        />
        <FieldError errors={message("is_visible")} />
      </FormGroup>

      <details
        open={seoOpen}
        onToggle={(event) => setSeoOpen(event.currentTarget.open)}
        className="group rounded-xl ring-1 ring-foreground/10"
      >
        <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 px-4 font-semibold select-none hover:bg-muted/50 sm:px-5 [&::-webkit-details-marker]:hidden">
          {t("group.seoOptional")}
          <ChevronDown className="ms-auto size-4.5 text-muted-foreground transition-transform duration-200 group-open:rotate-180" aria-hidden />
        </summary>
        <div className="grid gap-4 px-4 pb-4 sm:px-5 sm:pb-5">
          <p className="text-sm text-soft-foreground">{t("seoHint")}</p>
          <div className="grid gap-4 sm:grid-cols-2">
            {text("seo_title_ar", { max: 255, limit: SEO_TITLE_LIMIT })}
            {text("seo_title_en", { ltr: true, max: 255, limit: SEO_TITLE_LIMIT })}
            {longText("seo_desc_ar", { limit: SEO_DESC_LIMIT })}
            {longText("seo_desc_en", { ltr: true, limit: SEO_DESC_LIMIT })}
          </div>
        </div>
      </details>

      <SaveBar
        always
        dirty={dirty}
        busy={busy}
        status={status}
        onUndo={
          brand
            ? () => {
                form.reset(initial);
                setServerMessage(undefined);
              }
            : undefined
        }
        submitLabel={busy ? t("saving") : brand ? t("save") : t("create")}
        idleText={brand ? undefined : t("barHintNew")}
      />
    </form>
  );
}
