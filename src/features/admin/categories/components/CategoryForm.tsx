"use client";

import { useEffect, useEffectEvent, useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { ChevronDown, FolderTree, ImageIcon, Languages, Search, Store } from "lucide-react";
import { ActionDialog } from "@/components/admin/ActionDialog";
import { GroupIcon, foldBodyClass, foldClass, foldSummaryClass } from "@/components/admin/GroupHead";
import { Counter, FormGroup, Required, SEO_DESC_LIMIT, SEO_TITLE_LIMIT, SwitchRow, Suffix, formInputClass } from "@/components/admin/FormParts";
import { SaveBar, type SaveStatus } from "@/components/admin/SaveBar";
import { Dialog } from "@/components/admin/ui/dialog";
import { ImageField } from "@/features/admin/uploads/components/ImageField";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/admin/ui/field";
import { Input } from "@/components/admin/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/admin/ui/native-select";
import { Textarea } from "@/components/admin/ui/textarea";
import { useLeaveWarning } from "@/hooks/use-leave-warning";
import { adoptSaved } from "@/lib/adopt-saved";
import { ApiError } from "@/lib/api/errors";
import { slugFrom } from "@/lib/slug";
import { cn } from "@/lib/utils";
import { useSaveCategory } from "../hooks";
import {
  categoryFormSchema,
  categoryToForm,
  emptyCategoryForm,
  formToInput,
  isCategoryFormField,
  wholesaleFields,
  type AdminCategory,
  type CategoryForm as FormValues,
  type CategoryFormField,
  type ParentChoice,
} from "../schemas";

/**
 * Create or edit a category (SRS §6.6), owner's design: names and link (the link follows the English
 * name on a new category), picture, place and the store switch,
 * wholesale (owner), SEO folded with length counters, and a save bar fixed at the bottom.
 * New: POST, then the category's page. Edit: PATCH with only the fields that changed; a changed
 * wholesale % asks first. The wholesale group shows only with prices.manage, and its fields are never
 * sent without it. A 422 shows under its field; the server's message is shown as is.
 */
export function CategoryForm({
  category,
  parents,
  fixedParentId,
  canPrices,
}: {
  category?: AdminCategory;
  /** The categories it may go under. */
  parents: ParentChoice[];
  /** New: the parent already chosen ("add a sub-category"). */
  fixedParentId?: number;
  canPrices: boolean;
}) {
  const t = useTranslations("Categories.form");
  const router = useRouter();
  const save = useSaveCategory(category?.id);
  const ids = useId();
  const [serverMessage, setServerMessage] = useState<string | undefined>();
  const [saved, setSaved] = useState(false);
  const [refreshing, startRefresh] = useTransition();
  const [slugTouched, setSlugTouched] = useState(false);
  const [seoOpen, setSeoOpen] = useState(false);
  const [confirmPct, setConfirmPct] = useState<FormValues | null>(null);

  const initial = category ? categoryToForm(category) : emptyCategoryForm(fixedParentId);
  const form = useForm<FormValues>({ resolver: zodResolver(categoryFormSchema), defaultValues: initial });
  const busy = save.isPending || refreshing;
  const dirty = form.formState.isDirty;
  useLeaveWarning(dirty && !busy);
  const hasChildren = (category?.children?.length ?? 0) > 0;
  // From "add a sub-category": the parent is already chosen, so it shows as text, not a list.
  const fixedParent = !category && fixedParentId !== undefined ? parents.find((top) => top.id === fixedParentId) : undefined;

  // The category can change on the server from outside the form ("hide it instead" in the delete
  // dialog): the form takes the new values, except in the fields being edited.
  const followServer = useEffectEvent((copy: AdminCategory) => {
    const next = categoryToForm(copy);
    const last = form.formState.defaultValues as FormValues;
    if (JSON.stringify(next) !== JSON.stringify(last)) adoptSaved(form, next, last);
  });
  useEffect(() => {
    if (category) followServer(category);
  }, [category]);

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
    // A new wholesale % changes what traders pay for every product of the category without its own
    // wholesale price (owner's request): asked first.
    if (category && canPrices && values.wholesale_discount_pct.trim() !== initial.wholesale_discount_pct.trim()) {
      setConfirmPct(values);
      return;
    }
    send(values);
  }, (errors) => {
    // A wrong SEO field opens its folded section.
    if (Object.keys(errors).some((key) => key.startsWith("seo_"))) setSeoOpen(true);
  });

  function send(values: FormValues) {
    // New: every field. Edit: only what differs from the saved category (a field typed back is not sent).
    const fields = (Object.keys(values) as CategoryFormField[]).filter(
      (key) => (canPrices || !wholesaleFields.has(key)) && (!category || values[key] !== initial[key]),
    );
    if (category && fields.length === 0) {
      setSaved(true);
      return;
    }

    const sent = structuredClone(form.getValues());
    save.mutate(formToInput(values, fields), {
      onSuccess: (result) =>
        startRefresh(() => {
          if (!category) {
            router.push(`/admin/categories/${result.id}`);
            return;
          }
          adoptSaved(form, categoryToForm(result), sent);
          setSaved(true);
          router.refresh();
        }),
      onError: (failure) => {
        const apiError = failure instanceof ApiError ? failure : new ApiError(0, null);
        let placed = false;
        for (const [field, messages] of Object.entries(apiError.fieldErrors)) {
          if (isCategoryFormField(field) && messages[0]) {
            if (field.startsWith("seo_")) setSeoOpen(true);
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
  }

  const watched = useWatch({ control: form.control });

  const status: SaveStatus = serverMessage
    ? { kind: "error", text: serverMessage }
    : saved && !dirty
      ? { kind: "saved", text: t("saved") }
      : undefined;

  const text = (field: CategoryFormField, options: { ltr?: boolean; max: number; required?: boolean; limit?: number }) => (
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
          // New category: the link follows the English name until it is typed by hand.
          onChange: field === "name_en" && !category && !slugTouched ? (event) => form.setValue("slug", slugFrom(event.target.value, 140)) : undefined,
        })}
      />
      {options.limit ? <Counter value={String(watched[field] ?? "")} limit={options.limit} /> : null}
      <FieldError errors={message(field)} />
    </Field>
  );

  const longText = (field: CategoryFormField, options: { ltr?: boolean; limit: number }) => (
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
      <Counter value={String(watched[field] ?? "")} limit={options.limit} />
      <FieldError errors={message(field)} />
    </Field>
  );

  const pct = watched.wholesale_discount_pct?.trim() ?? "";

  return (
    <form noValidate onSubmit={(event) => void submit(event)} className="grid gap-4">
      <FormGroup icon={Languages} title={t("group.names")}>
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
            maxLength={140}
            className={cn(formInputClass, "ph-arabic")}
            aria-invalid={!!message("slug")}
            {...form.register("slug", { onChange: () => setSlugTouched(true) })}
          />
          <FieldDescription>{category ? t("slugEditHint") : t("slugNewHint")}</FieldDescription>
          <FieldError errors={message("slug")} />
        </Field>
      </FormGroup>

      <FormGroup icon={ImageIcon} title={t("group.image")}>
        <Controller
          control={form.control}
          name="image_path"
          render={({ field }) => (
            <ImageField
              purpose="category"
              label={t("image_path")}
              hint={t("imageHint")}
              square
              pasteAnywhere
              saved={category?.image_path && category.image ? { path: category.image_path, url: category.image.md } : null}
              value={field.value}
              onChange={field.onChange}
              error={message("image_path")?.[0]?.message}
            />
          )}
        />
      </FormGroup>

      <FormGroup icon={FolderTree} title={t("group.place")}>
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
            <SwitchRow
              label={t("is_visible")}
              hint={t("visibleHint")}
              on={t("visibleOn")}
              off={t("visibleOff")}
              checked={field.value}
              onChange={field.onChange}
            />
          )}
        />
        <FieldError errors={message("is_visible")} />
      </FormGroup>

      {canPrices ? (
        <FormGroup icon={Store} title={t("group.wholesale")} hint={t("wholesaleHint")}>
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
                  className={cn(formInputClass, "ph-arabic px-9 font-latin tabular-nums")}
                  aria-invalid={!!message("wholesale_discount_pct")}
                  {...form.register("wholesale_discount_pct")}
                />
              </Suffix>
              {/* The percentage as typed, never a computed price: the server computes and rounds prices. */}
              <FieldDescription aria-live="polite">
                {pct && !message("wholesale_discount_pct") ? t("pctLive", { pct }) : t("pctHint")}
              </FieldDescription>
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
                className={cn(formInputClass, "ph-arabic font-latin tabular-nums")}
                aria-invalid={!!message("wholesale_min_qty")}
                {...form.register("wholesale_min_qty")}
              />
              <FieldDescription>{t("minQtyHint")}</FieldDescription>
              <FieldError errors={message("wholesale_min_qty")} />
            </Field>
          </div>
        </FormGroup>
      ) : null}

      <details
        open={seoOpen}
        onToggle={(event) => setSeoOpen(event.currentTarget.open)}
        className={foldClass}
      >
        <summary className={foldSummaryClass}>
          <GroupIcon icon={Search} />
          {t("group.seoOptional")}
          <ChevronDown className="ms-auto size-4.5 text-muted-foreground transition-transform duration-200 group-open:rotate-180" aria-hidden />
        </summary>
        <div className={foldBodyClass}>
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
          category
            ? () => {
                form.reset(initial);
                setServerMessage(undefined);
              }
            : undefined
        }
        submitLabel={busy ? t("saving") : category ? t("save") : t("create")}
        idleText={t("barHint")}
      />

      <Dialog open={confirmPct !== null} onOpenChange={(next) => !next && !busy && setConfirmPct(null)}>
        {confirmPct ? (
          <ActionDialog
            title={t("pctConfirmTitle")}
            description={
              category?.wholesale_from_pct_count == null
                ? t("pctConfirmText")
                : t("pctConfirmCount", { count: category.wholesale_from_pct_count })
            }
            submitLabel={t("pctConfirm")}
            busy={busy}
            error={undefined}
            onSubmit={() => {
              const values = confirmPct;
              setConfirmPct(null);
              send(values);
            }}
          />
        ) : null}
      </Dialog>
    </form>
  );
}
