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
import { NativeSelect, NativeSelectOptGroup, NativeSelectOption } from "@/components/admin/ui/native-select";
import { Textarea } from "@/components/admin/ui/textarea";
import { RichTextEditor } from "@/features/admin/editor/components/RichTextEditor";
import { ApiError } from "@/lib/api/errors";
import { cn } from "@/lib/utils";
import { useSaveProduct } from "../hooks";
import {
  categoryChoices,
  emptyProductForm,
  formToInput,
  isProductFormField,
  productFormSchema,
  productToForm,
  wholesaleFields,
  type AdminBrand,
  type AdminCategory,
  type AdminProductDetail,
  type ProductForm as FormValues,
  type ProductFormField,
} from "../schemas";
import { QuickBrandDialog } from "./QuickBrandDialog";

const selectClass = "w-full [&_select]:h-11 [&_select]:rounded-lg [&_select]:text-base";

/**
 * Create or edit a product's own fields (SRS §6.5): basics, description in each language, wholesale
 * (owner only, never shown or sent without prices.manage) and SEO. New: POST (the product starts
 * hidden), then its page. Edit: PATCH with only the fields that changed. A 422 shows under its field.
 */
export function ProductForm({
  product,
  categories,
  brands: initialBrands,
  canPrices,
}: {
  product?: AdminProductDetail;
  categories: AdminCategory[];
  brands: AdminBrand[];
  canPrices: boolean;
}) {
  const t = useTranslations("Products.form");
  const router = useRouter();
  const save = useSaveProduct(product?.id);
  const ids = useId();
  const [serverMessage, setServerMessage] = useState<string | undefined>();
  const [saved, setSaved] = useState(false);
  const [refreshing, startRefresh] = useTransition();
  // Brands added with "new brand" join the list at once, before the page is refreshed.
  const [addedBrands, setAddedBrands] = useState<AdminBrand[]>([]);
  const brands = [...initialBrands, ...addedBrands.filter((added) => !initialBrands.some((brand) => brand.id === added.id))];

  const initial = product ? productToForm(product) : emptyProductForm;
  const form = useForm<FormValues>({ resolver: zodResolver(productFormSchema), defaultValues: initial });
  const busy = save.isPending || refreshing;

  const message = (field: ProductFormField) => {
    const error = form.formState.errors[field];
    if (!error?.message) return undefined;
    return [{ message: error.type === "server" ? error.message : t(`error.${error.message}` as Parameters<typeof t>[0]) }];
  };
  const id = (field: ProductFormField) => `${ids}-${field}`;

  const submit = form.handleSubmit((values) => {
    setServerMessage(undefined);
    setSaved(false);
    if (product && values.slug.trim() === "") {
      form.setError("slug", { type: "client", message: "slugRequired" }, { shouldFocus: true });
      return;
    }
    // New: every field. Edit: only what differs from the saved product. Wholesale only with prices.manage.
    const fields = (Object.keys(values) as ProductFormField[]).filter(
      (key) => (canPrices || !wholesaleFields.has(key)) && (!product || values[key] !== initial[key]),
    );
    if (product && fields.length === 0) {
      setSaved(true);
      return;
    }

    save.mutate(formToInput(values, fields), {
      onSuccess: (result) =>
        startRefresh(() => {
          if (!product) {
            router.push(`/admin/products/${result.id}`);
            return;
          }
          form.reset(productToForm(result));
          setSaved(true);
          router.refresh();
        }),
      onError: (failure) => {
        const apiError = failure instanceof ApiError ? failure : new ApiError(0, null);
        let placed = false;
        for (const [field, messages] of Object.entries(apiError.fieldErrors)) {
          if (isProductFormField(field) && messages[0]) {
            form.setError(field, { type: "server", message: messages[0] }, { shouldFocus: !placed });
            placed = true;
          }
        }
        if (placed) return;
        setServerMessage(apiError.message || t("error.generic"));
        // A lost session or a deleted product: reloading shows the login or not-found page.
        if (apiError.status === 401 || apiError.status === 404) startRefresh(() => router.refresh());
      },
    });
  });

  const text = (field: ProductFormField, options: { ltr?: boolean; max: number; hint?: string; mono?: boolean }) => (
    <Field data-invalid={!!message(field)}>
      <FieldLabel htmlFor={id(field)}>{t(field)}</FieldLabel>
      <Input
        placeholder={t(`placeholder.${field}` as Parameters<typeof t>[0])}
        id={id(field)}
        dir={options.ltr ? "ltr" : undefined}
        autoComplete="off"
        maxLength={options.max}
        className={cn(formInputClass, options.mono && "font-mono")}
        aria-invalid={!!message(field)}
        {...form.register(field)}
      />
      {options.hint ? <FieldDescription>{options.hint}</FieldDescription> : null}
      <FieldError errors={message(field)} />
    </Field>
  );

  const richText = (field: "description_ar" | "description_en", dir: "rtl" | "ltr") => (
    <Field data-invalid={!!message(field)}>
      {/* The editor is a contenteditable box, not an input: the label names it through aria-labelledby. */}
      <FieldLabel id={`${id(field)}-label`} htmlFor={id(field)}>
        {t(field)}
      </FieldLabel>
      <Controller
        control={form.control}
        name={field}
        render={({ field: control }) => (
          <RichTextEditor
            id={id(field)}
            value={control.value}
            onChange={control.onChange}
            dir={dir}
            placeholder={t(`placeholder.${field}`)}
            invalid={!!message(field)}
            labelledBy={`${id(field)}-label`}
          />
        )}
      />
      <FieldError errors={message(field)} />
    </Field>
  );

  const longText = (field: ProductFormField, options: { ltr?: boolean; rows: number; max: number }) => (
    <Field data-invalid={!!message(field)}>
      <FieldLabel htmlFor={id(field)}>{t(field)}</FieldLabel>
      <Textarea
        placeholder={t(`placeholder.${field}` as Parameters<typeof t>[0])}
        id={id(field)}
        dir={options.ltr ? "ltr" : undefined}
        maxLength={options.max}
        rows={options.rows}
        className="rounded-lg text-base md:text-base"
        aria-invalid={!!message(field)}
        {...form.register(field)}
      />
      <FieldError errors={message(field)} />
    </Field>
  );

  return (
    <form noValidate onSubmit={(event) => void submit(event)} className="grid gap-4">
      <FormGroup title={t("group.basics")}>
        <div className="grid gap-4 sm:grid-cols-2">
          {text("name_ar", { max: 200 })}
          {text("name_en", { ltr: true, max: 200 })}
        </div>

        <Field data-invalid={!!message("category_id")}>
          <FieldLabel htmlFor={id("category_id")}>{t("category_id")}</FieldLabel>
          <NativeSelect id={id("category_id")} className={selectClass} aria-invalid={!!message("category_id")} {...form.register("category_id")}>
            <NativeSelectOption value="" disabled>
              {t("categoryPick")}
            </NativeSelectOption>
            {categoryChoices(categories).map(({ group, options }) => {
              const items = options.map((category) => (
                <NativeSelectOption key={category.id} value={String(category.id)}>
                  {category.name_ar}
                  {category.is_visible === false ? ` ${t("hiddenSuffix")}` : ""}
                </NativeSelectOption>
              ));
              return group ? (
                <NativeSelectOptGroup key={group.id} label={`${group.name_ar ?? ""}${group.is_visible === false ? ` ${t("hiddenSuffix")}` : ""}`}>
                  {items}
                </NativeSelectOptGroup>
              ) : (
                items
              );
            })}
          </NativeSelect>
          <FieldDescription>{t("categoryHint")}</FieldDescription>
          <FieldError errors={message("category_id")} />
        </Field>

        <Field data-invalid={!!message("brand_id")}>
          <FieldLabel htmlFor={id("brand_id")}>{t("brand_id")}</FieldLabel>
          <div className="flex gap-2">
            {/* Controlled, so a brand added by "new brand" is selected once its option exists. */}
            <Controller
              control={form.control}
              name="brand_id"
              render={({ field }) => (
                <NativeSelect
                  id={id("brand_id")}
                  className={cn(selectClass, "min-w-0 flex-1")}
                  aria-invalid={!!message("brand_id")}
                  name={field.name}
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  ref={field.ref}
                >
                  <NativeSelectOption value="">{t("noBrand")}</NativeSelectOption>
                  {brands.map((brand) => (
                    <NativeSelectOption key={brand.id} value={String(brand.id)}>
                      {brand.name_ar}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              )}
            />
            <QuickBrandDialog
              onCreated={(brand) => {
                setAddedBrands((list) => [...list, brand]);
                form.setValue("brand_id", String(brand.id), { shouldDirty: true });
                // The new brand also shows in the filters and other pages after a refresh.
                router.refresh();
              }}
            />
          </div>
          <FieldError errors={message("brand_id")} />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          {text("model_number", { ltr: true, max: 80 })}
          <Field data-invalid={!!message("slug")}>
            <FieldLabel htmlFor={id("slug")}>{t("slug")}</FieldLabel>
            <Input
              placeholder={t("placeholder.slug")}
              id={id("slug")}
              dir="ltr"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              maxLength={220}
              className={cn(formInputClass, "font-mono")}
              aria-invalid={!!message("slug")}
              {...form.register("slug")}
            />
            <FieldDescription>{product ? t("slugEditHint") : t("slugNewHint")}</FieldDescription>
            <FieldError errors={message("slug")} />
          </Field>
          {text("warranty_ar", { max: 120 })}
          {text("warranty_en", { ltr: true, max: 120 })}
        </div>

        <Controller
          control={form.control}
          name="is_featured"
          render={({ field }) => (
            <CheckRow label={t("is_featured")} hint={t("featuredHint")} checked={field.value} onChange={field.onChange} />
          )}
        />
      </FormGroup>

      <FormGroup title={t("group.description")} hint={t("descriptionHint")}>
        {richText("description_ar", "rtl")}
        {richText("description_en", "ltr")}
      </FormGroup>

      {canPrices ? (
        <FormGroup title={t("group.wholesale")} hint={t("wholesaleHint")}>
          <Controller
            control={form.control}
            name="wholesale_excluded"
            render={({ field }) => (
              <CheckRow label={t("wholesale_excluded")} hint={t("wholesaleExcludedHint")} checked={field.value} onChange={field.onChange} />
            )}
          />
          <FieldError errors={message("wholesale_excluded")} />
          <Field data-invalid={!!message("wholesale_min_qty")}>
            <FieldLabel htmlFor={id("wholesale_min_qty")}>{t("wholesale_min_qty")}</FieldLabel>
            <Input
              placeholder={t("placeholder.wholesale_min_qty")}
              id={id("wholesale_min_qty")}
              dir="ltr"
              inputMode="numeric"
              autoComplete="off"
              maxLength={6}
              className={cn(formInputClass, "font-latin sm:max-w-40")}
              aria-invalid={!!message("wholesale_min_qty")}
              {...form.register("wholesale_min_qty")}
            />
            <FieldDescription>{t("wholesaleMinQtyHint")}</FieldDescription>
            <FieldError errors={message("wholesale_min_qty")} />
          </Field>
        </FormGroup>
      ) : null}

      <FormGroup title={t("group.seo")} hint={t("seoHint")}>
        <div className="grid gap-4 sm:grid-cols-2">
          {text("seo_title_ar", { max: 255 })}
          {text("seo_title_en", { ltr: true, max: 255 })}
          {longText("seo_desc_ar", { rows: 3, max: 500 })}
          {longText("seo_desc_en", { ltr: true, rows: 3, max: 500 })}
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

      <div className="flex flex-col items-stretch gap-2 sm:flex-row sm:items-center sm:justify-end">
        {product ? null : <p className="text-sm text-soft-foreground sm:me-auto">{t("createHint")}</p>}
        <Button type="submit" disabled={busy} className="h-11 w-full rounded-lg px-5 text-[0.9375rem] sm:w-auto">
          {busy ? <LoaderCircle className="size-4.5 animate-spin" aria-hidden /> : null}
          {busy ? t("saving") : product ? t("save") : t("create")}
        </Button>
      </div>
    </form>
  );
}
