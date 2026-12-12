"use client";

import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { CircleCheck, LoaderCircle } from "lucide-react";
import { CheckRow, FormGroup, Suffix, formInputClass } from "@/components/admin/FormParts";
import { Button } from "@/components/admin/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/admin/ui/field";
import { Input } from "@/components/admin/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/admin/ui/native-select";
import { Textarea } from "@/components/admin/ui/textarea";
import { ApiError } from "@/lib/api/errors";
import { cn } from "@/lib/utils";
import { useSaveCategory } from "../hooks";
import {
  categoryFormSchema,
  categoryToForm,
  emptyCategoryForm,
  formToInput,
  isCategoryFormField,
  parentChoices,
  wholesaleFields,
  type AdminCategory,
  type CategoryForm as FormValues,
  type CategoryFormField,
} from "../schemas";

/**
 * Create or edit a category (SRS §6.6). New: POST, then the category's page. Edit: PATCH with only
 * the fields that changed, then the page is refreshed from the server. The wholesale group shows
 * only with prices.manage (the owner), and its fields are never sent without it.
 * A 422 shows under its field; the server's message is shown as is.
 */
export function CategoryForm({
  category,
  tree,
  parentId,
  canPrices,
}: {
  category?: AdminCategory;
  tree: AdminCategory[];
  parentId?: number;
  canPrices: boolean;
}) {
  const t = useTranslations("Categories.form");
  const router = useRouter();
  const save = useSaveCategory(category?.id);
  const ids = useId();
  const [serverMessage, setServerMessage] = useState<string | undefined>();
  const [saved, setSaved] = useState(false);
  const [refreshing, startRefresh] = useTransition();

  const initial = category ? categoryToForm(category) : emptyCategoryForm(parentId);
  const form = useForm<FormValues>({ resolver: zodResolver(categoryFormSchema), defaultValues: initial });
  const busy = save.isPending || refreshing;
  const parents = parentChoices(tree, category);
  const hasChildren = (category?.children?.length ?? 0) > 0;
  // From "add a sub-category": the parent is already chosen, so it shows as text, not a list.
  const fixedParent = !category && parentId !== undefined ? tree.find((top) => top.id === parentId) : undefined;

  const message = (field: CategoryFormField) => {
    const error = form.formState.errors[field];
    if (!error?.message) return undefined;
    return [{ message: error.type === "server" ? error.message : t(`error.${error.message}` as Parameters<typeof t>[0]) }];
  };
  const id = (field: CategoryFormField) => `${ids}-${field}`;

  const submit = form.handleSubmit((values) => {
    setServerMessage(undefined);
    setSaved(false);
    if (category && values.slug.trim() === "") {
      form.setError("slug", { type: "client", message: "slugRequired" }, { shouldFocus: true });
      return;
    }
    // New: every field. Edit: only what differs from the saved category (a field typed back is not sent).
    const fields = (Object.keys(values) as CategoryFormField[]).filter(
      (key) => (canPrices || !wholesaleFields.has(key)) && (!category || values[key] !== initial[key]),
    );
    if (category && fields.length === 0) {
      setSaved(true);
      return;
    }

    save.mutate(formToInput(values, fields), {
      onSuccess: (result) =>
        startRefresh(() => {
          if (!category) {
            router.push(`/admin/categories/${result.id}`);
            return;
          }
          form.reset(categoryToForm(result));
          setSaved(true);
          router.refresh();
        }),
      onError: (failure) => {
        const apiError = failure instanceof ApiError ? failure : new ApiError(0, null);
        let placed = false;
        for (const [field, messages] of Object.entries(apiError.fieldErrors)) {
          if (isCategoryFormField(field) && messages[0]) {
            form.setError(field, { type: "server", message: messages[0] }, { shouldFocus: !placed });
            placed = true;
          }
        }
        if (placed) return;
        setServerMessage(apiError.message || t("error.generic"));
        // A lost session or a deleted category: reloading shows the login or not-found page.
        if (apiError.status === 401 || apiError.status === 404) startRefresh(() => router.refresh());
      },
    });
  });

  const text = (field: CategoryFormField, options: { ltr?: boolean; max: number }) => (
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

  const longText = (field: CategoryFormField, options: { ltr?: boolean }) => (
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
          <FieldDescription>{category ? t("slugEditHint") : t("slugNewHint")}</FieldDescription>
          <FieldError errors={message("slug")} />
        </Field>
      </FormGroup>

      <FormGroup title={t("group.place")}>
        {/* Two levels only: a category with children stays at the top, so there is nothing to pick. */}
        {hasChildren ? (
          <p className="rounded-lg bg-muted px-3 py-2.5 text-sm/6 text-soft-foreground">{t("parentLocked")}</p>
        ) : fixedParent ? (
          <p className="rounded-lg bg-muted px-3 py-2.5 text-sm/6 text-soft-foreground">
            {t.rich("parentFixed", { parent: () => <span className="font-semibold text-foreground">{fixedParent.name_ar}</span> })}
          </p>
        ) : (
          <Field data-invalid={!!message("parent_id")}>
            <FieldLabel htmlFor={id("parent_id")}>{t("parent_id")}</FieldLabel>
            <NativeSelect
              id={id("parent_id")}
              className="w-full [&_select]:h-11 [&_select]:rounded-lg [&_select]:text-base"
              aria-invalid={!!message("parent_id")}
              {...form.register("parent_id")}
            >
              <NativeSelectOption value="">{t("topLevel")}</NativeSelectOption>
              {parents.map((parent) => (
                <NativeSelectOption key={parent.id} value={String(parent.id)}>
                  {parent.name_ar}
                </NativeSelectOption>
              ))}
            </NativeSelect>
            <FieldDescription>{t("parentHint")}</FieldDescription>
            <FieldError errors={message("parent_id")} />
          </Field>
        )}
        <Controller
          control={form.control}
          name="is_visible"
          render={({ field }) => (
            <CheckRow label={t("is_visible")} hint={t("visibleHint")} checked={field.value} onChange={field.onChange} />
          )}
        />
        <FieldError errors={message("is_visible")} />
      </FormGroup>

      {canPrices ? (
        <FormGroup title={t("group.wholesale")} hint={t("wholesaleHint")}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field data-invalid={!!message("wholesale_discount_pct")}>
              <FieldLabel htmlFor={id("wholesale_discount_pct")}>{t("wholesale_discount_pct")}</FieldLabel>
              <Suffix suffix="%">
                <Input
                  placeholder={t("placeholder.wholesale_discount_pct")}
                  id={id("wholesale_discount_pct")}
                  dir="ltr"
                  inputMode="decimal"
                  autoComplete="off"
                  className={cn(formInputClass, "pe-9 font-latin")}
                  aria-invalid={!!message("wholesale_discount_pct")}
                  {...form.register("wholesale_discount_pct")}
                />
              </Suffix>
              <FieldDescription>{t("pctHint")}</FieldDescription>
              <FieldError errors={message("wholesale_discount_pct")} />
            </Field>
            <Field data-invalid={!!message("wholesale_min_qty")}>
              <FieldLabel htmlFor={id("wholesale_min_qty")}>{t("wholesale_min_qty")}</FieldLabel>
              <Input
                placeholder={t("placeholder.wholesale_min_qty")}
                id={id("wholesale_min_qty")}
                dir="ltr"
                inputMode="numeric"
                autoComplete="off"
                className={cn(formInputClass, "font-latin")}
                aria-invalid={!!message("wholesale_min_qty")}
                {...form.register("wholesale_min_qty")}
              />
              <FieldDescription>{t("minQtyHint")}</FieldDescription>
              <FieldError errors={message("wholesale_min_qty")} />
            </Field>
          </div>
        </FormGroup>
      ) : null}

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
          {busy ? t("saving") : category ? t("save") : t("create")}
        </Button>
      </div>
    </form>
  );
}
