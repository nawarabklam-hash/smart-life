"use client";

import { useEffect, useEffectEvent, useId, useRef, useState, useTransition, type ReactNode, type SyntheticEvent } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { BadgeDollarSign, ChevronDown, CircleCheck, CircleDashed, Info, ListChecks, LoaderCircle, Plus } from "lucide-react";
import { Checkbox } from "@/components/admin/ui/checkbox";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/admin/ui/tooltip";
import { CheckRow, formInputClass } from "@/components/admin/FormParts";
import { Button } from "@/components/admin/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/admin/ui/field";
import { Input } from "@/components/admin/ui/input";
import { NativeSelect, NativeSelectOptGroup, NativeSelectOption } from "@/components/admin/ui/native-select";
import { Switch } from "@/components/admin/ui/switch";
import { Textarea } from "@/components/admin/ui/textarea";
import { LazyRichTextEditor } from "@/features/admin/editor/components/LazyRichTextEditor";
import { useLeaveWarning } from "@/hooks/use-leave-warning";
import { ApiError } from "@/lib/api/errors";
import { slugFrom } from "@/lib/slug";
import { cn } from "@/lib/utils";
import { GroupIcon, groupHeadClass } from "@/components/admin/GroupHead";
import { useSaveProduct, useSaveVariantsOf, useUploadProductImages } from "../hooks";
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
  type MissingRequirement,
  type ProductForm as FormValues,
  type ProductFormField,
} from "../schemas";
import { buildUpdate, draftsOf, rebaseDrafts, serverRowErrors, type AdminOptionType, type VariantDraft } from "../variants";
import { OptionsEditor } from "./OptionsEditor";
import { IMAGES_ADD_ID, ProductImages, type ImageOptionGroup, type QueuedImage } from "./ProductImages";
import { VisibilitySwitch } from "./ProductSwitches";
import { QuickBrandDialog } from "./QuickBrandDialog";
import { MoneyField, SingleVariantFields, VariantsTable, type RowErrors } from "./VariantsEditor";

const selectClass = "w-full [&_select]:h-11 [&_select]:rounded-lg [&_select]:text-base";
const card = "rounded-xl border border-line bg-card p-4 sm:p-5";

/** Fields shown per language in the info card (the language switch picks which). */
const languageFields = { ar: ["name_ar", "warranty_ar", "description_ar"], en: ["name_en", "warranty_en", "description_en"] } as const;
const seoFields = new Set<ProductFormField>(["slug", "seo_title_ar", "seo_title_en", "seo_desc_ar", "seo_desc_en"]);

/** The four publish conditions of SRS §2.3, in the order the readiness card lists them. */
const requirements: MissingRequirement[] = ["name_ar", "category", "priced_variant", "image"];

type Status = { kind: "saved" | "error" | "info"; text: string } | undefined;


/** The one variant a new product gets on the server, as an empty row to type its prices in. */
const newDraft: VariantDraft = {
  id: 0,
  label: "",
  valueIds: [],
  valueNames: [],
  retail_price: "",
  compare_at_price: "",
  wholesale_price: "",
  effective_wholesale_price: null,
  barcode: "",
  is_available: true,
  stock_qty: "",
};

/**
 * A product's page, and the new product page (SRS §6.5), owner's design: the info (one language at a time) and the prices on the
 * main side; publish readiness, "featured", "offers", wholesale and search settings on the side. One save bar
 * sends everything that changed: the product's fields (PATCH) and its variants (PUT), then the page is
 * read again from the server. Options and visibility save on their own, as they did.
 */
export function ProductEditor({
  product,
  categories,
  brands: initialBrands,
  optionTypes,
  canPrices,
}: {
  /** Undefined on the new product page: saving creates it (POST), then sets its first price. */
  product?: AdminProductDetail;
  categories: AdminCategory[];
  brands: AdminBrand[];
  optionTypes: AdminOptionType[];
  canPrices: boolean;
}) {
  const t = useTranslations("Products.form");
  const tEdit = useTranslations("Products.edit");
  const tVariants = useTranslations("Products.variants");
  const router = useRouter();
  const ids = useId();
  const creating = !product;
  const saveProduct = useSaveProduct(product?.id);
  const saveVariants = useSaveVariantsOf();
  const [refreshing, startRefresh] = useTransition();
  const [status, setStatus] = useState<Status>();
  const [lang, setLang] = useState<"ar" | "en">("ar");
  // The English description's editor is made when English is first opened, then kept.
  const [englishOpened, setEnglishOpened] = useState(false);
  if (lang === "en" && !englishOpened) setEnglishOpened(true);
  const [seoOpen, setSeoOpen] = useState(false);
  const [showOptions, setShowOptions] = useState(false);
  // New product: the pictures wait here until "create product" (they need the product's id).
  const [queue, setQueue] = useState<QueuedImage[]>([]);
  const uploadImages = useUploadProductImages();
  // New product: the link follows the English name until it is typed by hand.
  const [slugTouched, setSlugTouched] = useState(false);
  // Brands added with "new brand" join the list at once, before the page is refreshed.
  const [addedBrands, setAddedBrands] = useState<AdminBrand[]>([]);
  const brands = [...initialBrands, ...addedBrands.filter((added) => !initialBrands.some((brand) => brand.id === added.id))];

  // The server's last known copy, which "changed" is measured against. A new copy arrives after any
  // refresh (a picture uploaded, the store switch, options...): what is typed and not saved yet stays.
  const [firstForm] = useState<FormValues>(() => (product ? productToForm(product) : emptyProductForm));
  const savedForm = useRef(firstForm);
  const form = useForm<FormValues>({ resolver: zodResolver(productFormSchema), defaultValues: firstForm });
  const [savedDrafts, setSavedDrafts] = useState<VariantDraft[]>(() => (product ? draftsOf(product.variants) : [newDraft]));
  const [drafts, setDrafts] = useState<VariantDraft[]>(savedDrafts);
  const [rowErrors, setRowErrors] = useState<RowErrors>({});
  const [source, setSource] = useState(product);
  if (product && source !== product) {
    const next = draftsOf(product.variants);
    setSource(product);
    setSavedDrafts(next);
    setDrafts(rebaseDrafts(savedDrafts, drafts, next));
  }

  /** Takes the server's values `next`, except in the fields edited since `from` (what was last saved or sent). */
  function adoptForm(next: FormValues, from: FormValues) {
    const keys = Object.keys(next) as ProductFormField[];
    if (from === savedForm.current && keys.every((key) => next[key] === from[key])) return;
    const now = { ...form.getValues() };
    savedForm.current = next;
    form.reset(next, { keepValues: true, keepErrors: true });
    for (const key of keys) form.setValue(key, now[key] === from[key] ? next[key] : now[key], { shouldDirty: true });
  }
  const followServer = useEffectEvent((copy: AdminProductDetail) => adoptForm(productToForm(copy), savedForm.current));
  useEffect(() => {
    if (product) followServer(product);
  }, [product]);

  // A product without options has one variant: its prices sit in the card. A new product is one too.
  const single = creating || (product.option_types.length === 0 && drafts.length === 1) ? drafts[0] : undefined;
  const variantsDirty = JSON.stringify(drafts) !== JSON.stringify(savedDrafts);
  const dirty = form.formState.isDirty || variantsDirty || queue.length > 0;
  // isSubmitting covers the moments between two requests of one save.
  const busy = form.formState.isSubmitting || saveProduct.isPending || saveVariants.isPending || uploadImages.isPending || refreshing;
  // Edited again after "saved": the bar says "unsaved".
  const shownStatus = status?.kind === "saved" && dirty ? undefined : status;

  // A long form is easy to lose: the browser asks before closing or reloading with unsaved changes.
  useLeaveWarning(dirty);

  const message = (field: ProductFormField) => {
    const error = form.formState.errors[field];
    if (!error?.message) return undefined;
    return [{ message: error.type === "server" ? error.message : t(`error.${error.message}` as Parameters<typeof t>[0]) }];
  };
  const id = (field: ProductFormField) => `${ids}-${field}`;

  function editDraft(draftId: number, change: Partial<VariantDraft>) {
    setStatus(undefined);
    setDrafts((list) => list.map((draft) => (draft.id === draftId ? { ...draft, ...change } : draft)));
    setRowErrors((all) => {
      const row = { ...all[draftId] };
      for (const field of Object.keys(change)) delete row[field as keyof typeof row];
      return { ...all, [draftId]: row };
    });
  }

  /** Shows a wrong field: switches the language or opens the side section it is in. */
  function reveal(field: ProductFormField) {
    if ((languageFields.en as readonly string[]).includes(field)) setLang("en");
    else if ((languageFields.ar as readonly string[]).includes(field)) setLang("ar");
    if (seoFields.has(field)) setSeoOpen(true);
  }

  function undo() {
    form.reset(savedForm.current);
    setDrafts(savedDrafts);
    setRowErrors({});
    setStatus(undefined);
  }

  /**
   * New product: POST every field (it starts hidden, with one unpriced "default" variant), then PUT
   * that variant's typed prices, barcode and availability, then open its page. Once the product
   * exists the page always opens, even if the prices fail: sending again would make a second product.
   */
  async function create(values: FormValues, fields: ProductFormField[]) {
    let created: AdminProductDetail;
    try {
      created = await saveProduct.mutateAsync(formToInput(values, fields));
    } catch (failure) {
      const apiError = failure instanceof ApiError ? failure : new ApiError(0, null);
      let placed = false;
      for (const [field, messages] of Object.entries(apiError.fieldErrors)) {
        if (isProductFormField(field) && messages[0]) {
          if (!placed) reveal(field);
          form.setError(field, { type: "server", message: messages[0] });
          placed = true;
        }
      }
      setStatus({ kind: "error", text: placed ? tEdit("fixFields") : apiError.message || t("error.generic") });
      if (apiError.status === 401) startRefresh(() => router.refresh());
      return;
    }
    const saved = draftsOf(created.variants);
    const first = saved[0];
    const typed = drafts[0];
    let pricesFailed = false;
    if (first && typed) {
      const update = buildUpdate(saved, [{ ...typed, id: first.id, label: first.label }], canPrices);
      if ("variants" in update && update.variants.length) {
        try {
          await saveVariants.mutateAsync({ id: created.id, variants: update.variants });
        } catch {
          pricesFailed = true;
        }
      }
    }
    let imagesFailed = false;
    if (queue.length) {
      setStatus({ kind: "info", text: tEdit("uploadingImages") });
      try {
        await uploadImages.mutateAsync({ id: created.id, files: queue.map((item) => item.file) });
      } catch {
        imagesFailed = true;
      }
    }
    form.reset(values); // nothing unsaved is left: leaving the page asks no question
    setQueue([]);
    const flags = new URLSearchParams();
    if (pricesFailed) flags.set("prices", "failed");
    if (imagesFailed) flags.set("images", "failed");
    const search = flags.size ? `?${flags}` : "";
    startRefresh(() => router.push(`/admin/products/${created.id}${search}`));
  }

  const submit = (event: SyntheticEvent) =>
    form.handleSubmit(
      async (values) => {
        const typed = { ...form.getValues() };
        setStatus(undefined);
        setRowErrors({});
        if (!creating && values.slug.trim() === "") {
          reveal("slug");
          form.setError("slug", { type: "client", message: "slugRequired" });
          return;
        }
        // New: every field. Edit: only what differs from the saved product. Wholesale only with prices.manage.
        const fields = (Object.keys(values) as ProductFormField[]).filter(
          (key) => (canPrices || !wholesaleFields.has(key)) && (creating || values[key] !== savedForm.current[key]),
        );
        const variants = buildUpdate(savedDrafts, drafts, canPrices);
        if ("errors" in variants) {
          setRowErrors(
            Object.fromEntries(
              Object.entries(variants.errors).map(([rowId, row]) => [
                rowId,
                Object.fromEntries(Object.entries(row).map(([field, key]) => [field, tVariants(`error.${key}` as Parameters<typeof tVariants>[0])])),
              ]),
            ),
          );
          setStatus({ kind: "error", text: tVariants("error.rows") });
          return;
        }
        if (creating) {
          await create(values, fields);
          return;
        }
        if (fields.length === 0 && variants.variants.length === 0) {
          setStatus({ kind: "info", text: tEdit("unchanged") });
          return;
        }

        // "Back soon" is kept only on a product that has run out, and the switch that says so is in the variants:
        // when both change, the mark goes after them (step 3), or the server would drop it without a word.
        const markAfter = variants.variants.length > 0 && values.coming_soon && fields.includes("coming_soon");
        const first = markAfter ? fields.filter((key) => key !== "coming_soon") : fields;

        // 1. The product's own fields.
        if (first.length) {
          try {
            // Saved from here on, whatever happens to the prices below.
            const sent = markAfter ? { ...typed, coming_soon: savedForm.current.coming_soon } : typed;
            adoptForm(productToForm(await saveProduct.mutateAsync(formToInput(values, first))), sent);
          } catch (failure) {
            const apiError = failure instanceof ApiError ? failure : new ApiError(0, null);
            let placed = false;
            for (const [field, messages] of Object.entries(apiError.fieldErrors)) {
              if (isProductFormField(field) && messages[0]) {
                if (!placed) reveal(field);
                form.setError(field, { type: "server", message: messages[0] });
                placed = true;
              }
            }
            if (!placed) setStatus({ kind: "error", text: apiError.message || t("error.generic") });
            else setStatus({ kind: "error", text: tEdit("fixFields") });
            if (apiError.status === 401 || apiError.status === 404) startRefresh(() => router.refresh());
            return;
          }
        }

        // 2. The variants: prices, barcodes, availability and order.
        if (variants.variants.length) {
          try {
            const { data } = await saveVariants.mutateAsync({ id: product.id, variants: variants.variants });
            const next = draftsOf(data.variants);
            setSavedDrafts(next);
            setDrafts((list) => rebaseDrafts(drafts, list, next));
          } catch (failure) {
            const apiError = failure instanceof ApiError ? failure : new ApiError(0, null);
            const rows = serverRowErrors(apiError.fieldErrors, variants.variants);
            if (Object.keys(rows).length) {
              setRowErrors(rows);
              setStatus({ kind: "error", text: tVariants("error.rows") });
            } else {
              setStatus({ kind: "error", text: apiError.message || tVariants("error.generic") });
            }
            // The product's fields may already be saved: the rest of the page shows it. What is typed stays.
            startRefresh(() => router.refresh());
            return;
          }
        }

        // 3. "Back soon", now that the product is out of stock.
        if (markAfter) {
          try {
            adoptForm(productToForm(await saveProduct.mutateAsync(formToInput(values, ["coming_soon"]))), typed);
          } catch (failure) {
            setStatus({ kind: "error", text: (failure instanceof ApiError && failure.message) || t("error.generic") });
            startRefresh(() => router.refresh());
            return;
          }
        }

        startRefresh(() => {
          setStatus({ kind: "saved", text: tEdit("saved") });
          router.refresh();
        });
      },
      (errors) => {
        const first = (Object.keys(errors) as ProductFormField[])[0];
        if (first) reveal(first);
        setStatus({ kind: "error", text: tEdit("fixFields") });
      },
    )(event);

  const text = (field: ProductFormField, options: { ltr?: boolean; auto?: boolean; max: number; hint?: string; mono?: boolean; required?: boolean }) => (
    <Field data-invalid={!!message(field)}>
      <FieldLabel htmlFor={id(field)}>
        {t(field)}
        {options.required ? <Required /> : null}
      </FieldLabel>
      <Input
        placeholder={t(`placeholder.${field}` as Parameters<typeof t>[0])}
        id={id(field)}
        dir={options.auto || options.ltr ? "ltr" : undefined}
        autoComplete="off"
        maxLength={options.max}
        className={cn(formInputClass, options.mono && "font-mono", options.auto && "ph-arabic")}
        aria-invalid={!!message(field)}
        aria-required={options.required || undefined}
        {...form.register(field, {
          // New product: the link follows the English name until it is typed by hand.
          onChange: field === "name_en" && creating && !slugTouched ? (event) => form.setValue("slug", slugFrom(event.target.value, 220)) : undefined,
        })}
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
          <LazyRichTextEditor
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

  /**
   * Owner only: the wholesale settings (owner's design): the wholesale price (one variant; several
   * variants have it per row), the minimum quantity, and "no wholesale price", which empties and
   * locks the wholesale price because the trader then pays the retail price.
   */
  const excluded = useWatch({ control: form.control, name: "wholesale_excluded" });
  const isOffer = useWatch({ control: form.control, name: "is_offer" });
  // An offer with no struck price looks like any other product: said, never refused (owner, 2026-12-30).
  const offerWithoutDiscount = isOffer && drafts.every((draft) => draft.compare_at_price.trim() === "");
  // The server keeps "back soon" only on a product with nothing left to order, so it is offered only then.
  const ranOut = !creating && !drafts.some((draft) => draft.is_available && draft.retail_price.trim() !== "");
  const wholesale = (
    <div className="grid gap-3 rounded-xl bg-row-hover p-4 ring-1 ring-foreground/5">
      <p className="text-[0.9375rem] font-semibold">{tEdit("wholesaleBox")}</p>
      <div className="grid gap-3 sm:grid-cols-2 sm:items-start">
        {single ? (
          <MoneyField
            draft={single}
            field="wholesale_price"
            canPrices={canPrices}
            disabled={excluded}
            error={rowErrors[single.id]?.wholesale_price}
            onEdit={editDraft}
          />
        ) : null}
        <Field data-invalid={!!message("wholesale_min_qty")} className="gap-1">
          <FieldLabel htmlFor={id("wholesale_min_qty")} className="text-xs font-medium text-soft-foreground">
            {t("wholesale_min_qty")}
          </FieldLabel>
          <Input
            placeholder={t("placeholder.wholesale_min_qty")}
            id={id("wholesale_min_qty")}
            dir="ltr"
            inputMode="numeric"
            autoComplete="off"
            maxLength={6}
            className="ph-arabic h-10 rounded-lg bg-background font-latin text-base tabular-nums md:text-base"
            aria-invalid={!!message("wholesale_min_qty")}
            {...form.register("wholesale_min_qty")}
          />
          <FieldDescription>{t("wholesaleMinQtyHint")}</FieldDescription>
          <FieldError errors={message("wholesale_min_qty")} />
        </Field>
      </div>
      <Controller
        control={form.control}
        name="wholesale_excluded"
        render={({ field }) => (
          <label className="flex min-h-10 cursor-pointer items-center gap-2.5 text-sm">
            <Checkbox
              checked={field.value}
              onCheckedChange={(value) => {
                const on = value === true;
                field.onChange(on);
                if (on && single) editDraft(single.id, { wholesale_price: "" });
              }}
              className="size-5"
            />
            <span>{t("wholesaleExcludedLine")}</span>
          </label>
        )}
      />
      <FieldError errors={message("wholesale_excluded")} />
    </div>
  );

  // New product: readiness from what is typed so far (the server decides once it exists). No pictures yet.
  const typedName = useWatch({ control: form.control, name: "name_ar" });
  const typedCategory = useWatch({ control: form.control, name: "category_id" });
  const previewMissing: MissingRequirement[] = [
    ...(typedName?.trim() ? [] : (["name_ar"] as const)),
    ...(typedCategory ? [] : (["category"] as const)),
    ...(drafts[0]?.retail_price.trim() ? [] : (["priced_variant"] as const)),
    ...(queue.length ? [] : (["image"] as const)),
  ];

  /** The readiness items lead to their field: scrolled to and focused (the name: in Arabic). */
  function jump(item: MissingRequirement) {
    if (item === "name_ar") setLang("ar");
    const target =
      item === "name_ar"
        ? id("name_ar")
        : item === "category"
          ? id("category_id")
          : item === "image"
            ? IMAGES_ADD_ID
            : drafts[0]
              ? `variant-${drafts[0].id}-retail_price`
              : undefined;
    if (!target) return;
    // After the language switch has shown the field.
    requestAnimationFrame(() => {
      const element = document.getElementById(target);
      element?.scrollIntoView({ behavior: "smooth", block: "center" });
      element?.focus({ preventScroll: true });
    });
  }

  // A dot on "English" while its name is empty: the English store would show the Arabic one.
  const englishName = useWatch({ control: form.control, name: "name_en" });
  const englishMissing = !englishName?.trim();
  const en = lang === "en";

  return (
    <form noValidate onSubmit={(event) => void submit(event)} className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
      {/* Main side: info and prices. */}
      <div className="grid min-w-0 gap-5">
        <section aria-labelledby={`${ids}-info`} className={card}>
          <div className={cn(groupHeadClass, "mb-4")}>
            <GroupIcon icon={Info} />
            <h2 id={`${ids}-info`} className="min-w-0 flex-1 text-[0.9375rem]/6 font-semibold text-title">
              {tEdit("info")}
            </h2>
            <div role="tablist" aria-label={tEdit("language")} className="flex rounded-lg bg-muted p-1">
              {(["ar", "en"] as const).map((key) => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={lang === key}
                  onClick={() => setLang(key)}
                  className={cn(
                    "flex items-center gap-1.5 rounded-md px-3 py-1 text-sm font-medium transition-colors duration-200",
                    lang === key ? "bg-background text-foreground shadow-sm" : "text-soft-foreground hover:text-foreground",
                  )}
                >
                  {key === "en" && englishMissing ? <span className="size-1.5 rounded-full bg-warning" aria-label={tEdit("englishMissing")} /> : null}
                  {tEdit(`lang.${key}`)}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-4">
            {/* Both languages stay in the form (hidden, not removed), so nothing typed is lost when switching. */}
            <div className={en ? "hidden" : "grid gap-4"}>{text("name_ar", { max: 200, required: true })}</div>
            <div className={en ? "grid gap-4" : "hidden"}>{text("name_en", { ltr: true, max: 200 })}</div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field data-invalid={!!message("category_id")}>
                <FieldLabel htmlFor={id("category_id")}>
                  {t("category_id")}
                  <Required />
                </FieldLabel>
                {/* Controlled like the brand: the registered (uncontrolled) select kept the old category in the
                    form, so changing it left Save disabled (owner, 2026-12-22). */}
                <Controller
                  control={form.control}
                  name="category_id"
                  render={({ field }) => (
                    <NativeSelect
                      id={id("category_id")}
                      className={selectClass}
                      aria-invalid={!!message("category_id")}
                      aria-required
                      name={field.name}
                      value={field.value}
                      onChange={field.onChange}
                      onBlur={field.onBlur}
                      ref={field.ref}
                    >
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
                  )}
                />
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
                    }}
                  />
                </div>
                <FieldError errors={message("brand_id")} />
              </Field>

              {text("model_number", { auto: true, max: 80 })}
              <div className={en ? "hidden" : "grid"}>{text("warranty_ar", { max: 120 })}</div>
              <div className={en ? "grid" : "hidden"}>{text("warranty_en", { ltr: true, max: 120 })}</div>
              <div className="sm:col-span-2">{text("video_url", { auto: true, max: 255, hint: t("videoHint") })}</div>
            </div>

            <div className={en ? "hidden" : "grid"}>{richText("description_ar", "rtl")}</div>
            <div className={en ? "grid" : "hidden"}>{englishOpened ? richText("description_en", "ltr") : null}</div>
          </div>
        </section>

        {product ? (
          <ProductImages productId={product.id} images={product.images} groups={imageGroups(product, optionTypes)} />
        ) : (
          <ProductImages queue={queue} onQueue={setQueue} />
        )}

        <section aria-labelledby={`${ids}-price`} className={card}>
          <div className={cn(groupHeadClass, "mb-4")}>
            <GroupIcon icon={BadgeDollarSign} />
            <h2 id={`${ids}-price`} className="min-w-0 flex-1 text-[0.9375rem]/6 font-semibold text-title">
              {tEdit("priceStock")}
            </h2>
            {single ? (
              <label className="inline-flex cursor-pointer items-center gap-2 text-sm">
                <span className={single.is_available ? "font-medium" : "text-soft-foreground"}>
                  {single.is_available ? tVariants("available") : tVariants("unavailable")}
                </span>
                <Switch
                  checked={single.is_available}
                  onCheckedChange={(checked) => editDraft(single.id, { is_available: checked })}
                  aria-label={tVariants("availableLabel", { name: product?.name_ar ?? "" })}
                />
              </label>
            ) : null}
          </div>

          {single ? (
            <div className="grid gap-4">
              <SingleVariantFields draft={single} canPrices={canPrices} errors={rowErrors} onEdit={editDraft} />
              {canPrices ? wholesale : <p className="text-sm text-soft-foreground">{tVariants("pricesStaff")}</p>}
              {!product ? (
                <p className="rounded-lg border border-dashed border-foreground/20 px-4 py-3 text-sm text-soft-foreground">{tEdit("optionsAfterCreate")}</p>
              ) : showOptions ? (
                <div className="rounded-lg p-3 ring-1 ring-foreground/10">
                  <OptionsEditor product={product} types={optionTypes} bare />
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowOptions(true)}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-dashed border-foreground/20 px-4 py-3 text-start text-sm transition-colors duration-200 hover:border-primary/50 hover:bg-primary/5"
                >
                  <span className="text-soft-foreground">{tEdit("hasOptions")}</span>
                  <span className="flex items-center gap-1 font-medium text-primary">
                    <Plus className="size-4" aria-hidden />
                    {tEdit("addOptions")}
                  </span>
                </button>
              )}
            </div>
          ) : (
            <div className="grid gap-5">
              {product ? <OptionsEditor product={product} types={optionTypes} bare /> : null}
              {product && drafts.length ? (
                <VariantsTable
                  product={product}
                  drafts={drafts}
                  canPrices={canPrices}
                  errors={rowErrors}
                  onEdit={editDraft}
                  onReorder={(order) => {
                    setStatus(undefined);
                    setDrafts((list) => order.map((rowId) => list.find((draft) => draft.id === rowId)).filter((draft) => draft !== undefined));
                  }}
                />
              ) : null}
              {canPrices ? wholesale : null}
            </div>
          )}
        </section>
      </div>

      {/* Side: readiness, featured, offers, wholesale, search. */}
      <aside className="grid min-w-0 gap-4">
        {product ? <Readiness product={product} onJump={jump} /> : <Readiness preview={previewMissing} onJump={jump} />}

        <div className="rounded-xl bg-card">
          <Controller
            control={form.control}
            name="is_featured"
            render={({ field }) => <CheckRow label={t("is_featured")} hint={t("featuredHint")} checked={field.value} onChange={field.onChange} />}
          />
        </div>

        <div className="grid gap-2 rounded-xl bg-card">
          <Controller
            control={form.control}
            name="is_offer"
            render={({ field }) => <CheckRow label={t("is_offer")} hint={t("offerHint")} checked={field.value} onChange={field.onChange} />}
          />
          {offerWithoutDiscount ? (
            <p role="status" className="mx-3 mb-3 rounded-lg bg-warning-soft px-3 py-2 text-sm/6 font-medium text-warning">
              {t("offerNoDiscount")}
            </p>
          ) : null}
        </div>

        {ranOut ? (
          <div className="rounded-xl bg-card">
            <Controller
              control={form.control}
              name="coming_soon"
              render={({ field }) => <CheckRow label={t("coming_soon")} hint={t("comingSoonHint")} checked={field.value} onChange={field.onChange} />}
            />
          </div>
        ) : null}

        <div className="overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10">
          <Section
            title={tEdit("seoSlug")}
            open={seoOpen}
            onToggle={setSeoOpen}
            first
          >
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
                {...form.register("slug", { onChange: () => setSlugTouched(true) })}
              />
              <FieldDescription>{creating ? t("slugNewHint") : t("slugEditHint")}</FieldDescription>
              <FieldError errors={message("slug")} />
            </Field>
            {text("seo_title_ar", { max: 255 })}
            {text("seo_title_en", { ltr: true, max: 255 })}
            {longText("seo_desc_ar", { rows: 3, max: 500 })}
            {longText("seo_desc_en", { ltr: true, rows: 3, max: 500 })}
          </Section>
        </div>
      </aside>

      {/* The save bar: stays at the bottom of the screen while scrolling. */}
      <div className="sticky bottom-0 z-10 lg:col-span-2">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl bg-card/95 px-4 py-3 shadow-sm ring-1 ring-foreground/10 backdrop-blur">
          <p
            role={shownStatus?.kind === "error" ? "alert" : "status"}
            className={cn(
              "flex min-w-0 flex-1 basis-48 items-center gap-2 text-sm",
              shownStatus?.kind === "error" ? "text-destructive" : shownStatus?.kind === "saved" ? "font-medium text-success" : "text-soft-foreground",
            )}
          >
            {shownStatus ? (
              <>
                {shownStatus.kind === "saved" ? <CircleCheck className="size-4.5 shrink-0" aria-hidden /> : null}
                {shownStatus.text}
              </>
            ) : creating ? (
              tEdit("createHint")
            ) : dirty ? (
              <>
                <span className="size-2 shrink-0 rounded-full bg-warning" aria-hidden />
                {tEdit("unsaved")}
              </>
            ) : (
              tEdit("allSaved")
            )}
          </p>
          <div className="flex gap-2">
            {dirty && !creating ? (
              <Button type="button" variant="ghost" className="h-10 rounded-lg px-4" disabled={busy} onClick={undo}>
                {tEdit("undo")}
              </Button>
            ) : null}
            <Button type="submit" disabled={busy || (!dirty && !creating)} className="h-10 rounded-lg px-6">
              {busy ? <LoaderCircle className="size-4.5 animate-spin" aria-hidden /> : null}
              {busy ? t("saving") : creating ? t("create") : tEdit("save")}
            </Button>
          </div>
        </div>
      </div>
    </form>
  );
}

/**
 * Publish readiness (SRS §2.3): the four conditions as a checklist with a progress bar, from the
 * server's saved copy, and the store switch. The switch stays off until the product is complete
 * (owner's decision); a product already shown can still be hidden.
 */
function Readiness({
  product,
  preview,
  onJump,
}: ({ product: AdminProductDetail; preview?: never } | { product?: never; preview: MissingRequirement[] }) & {
  onJump: (item: MissingRequirement) => void;
}) {
  const t = useTranslations("Products.edit");
  const missing = product ? product.missing_requirements : preview;
  const done = requirements.length - missing.length;
  const locked = product ? missing.length > 0 && !product.is_visible : true;
  const titleId = `ready-${product?.id ?? "new"}`;

  return (
    <section aria-labelledby={titleId} className={card}>
      <div className={groupHeadClass}>
        <GroupIcon icon={ListChecks} />
        <h2 id={titleId} className="min-w-0 flex-1 text-[0.9375rem]/6 font-semibold text-title">
          {t("readiness")}
        </h2>
        <span className="text-sm text-soft-foreground tabular-nums">{t("readyCount", { done, total: requirements.length })}</span>
      </div>
      <div className="mt-3 grid grid-cols-4 gap-1" aria-hidden>
        {requirements.map((item, index) => (
          <span key={item} className={cn("h-1.5 rounded-full", index < done ? "bg-primary" : "bg-muted")} />
        ))}
      </div>
      <ul className="mt-2 grid gap-0.5 text-sm">
        {requirements.map((item) => {
          const lacking = missing.includes(item);
          return (
            <li key={item}>
              <button
                type="button"
                onClick={() => onJump(item)}
                className="flex min-h-10 w-full items-center gap-2 rounded-md px-1 text-start transition-colors duration-200 hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
              >
                {lacking ? (
                  <CircleDashed className="size-4.5 shrink-0 text-warning" aria-hidden />
                ) : (
                  <CircleCheck className="size-4.5 shrink-0 text-success" aria-hidden />
                )}
                <span className={lacking ? "font-medium" : "text-soft-foreground"}>{t(`requirement.${item}`)}</span>
                <span className="sr-only">{lacking ? t("lacking") : t("done")}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <div className="mt-4 grid gap-1 border-t pt-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm">{t("showInStore")}</span>
          {locked ? (
            <Tooltip>
              <TooltipTrigger render={<span tabIndex={0} className="rounded-full focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none" />}>
                {product ? (
                  <VisibilitySwitch id={product.id} name={product.name_ar ?? ""} visible={product.is_visible} disabled />
                ) : (
                  <Switch checked={false} disabled aria-label={t("showInStore")} />
                )}
              </TooltipTrigger>
              <TooltipContent>{t("lockedTip")}</TooltipContent>
            </Tooltip>
          ) : product ? (
            <VisibilitySwitch id={product.id} name={product.name_ar ?? ""} visible={product.is_visible} />
          ) : null}
        </div>
        <p className="text-xs text-soft-foreground">{product ? (locked ? t("lockedHint") : null) : t("newHidden")}</p>
      </div>
    </section>
  );
}

/** The small red star of a required field (owner's design). */
function Required() {
  return (
    <span aria-hidden className="text-destructive">
      *
    </span>
  );
}

/** A side section that folds open (wholesale, search and link). Opens by itself when a field in it is wrong. */
function Section({
  title,
  tag,
  open,
  onToggle,
  first,
  children,
}: {
  title: string;
  tag?: string;
  open: boolean;
  onToggle: (open: boolean) => void;
  first?: boolean;
  children: ReactNode;
}) {
  return (
    <details open={open} onToggle={(event) => onToggle(event.currentTarget.open)} className={cn("group", !first && "border-t first:border-t-0")}>
      <summary className="flex h-12 cursor-pointer list-none items-center gap-2 px-4 font-semibold select-none hover:bg-muted/50 [&::-webkit-details-marker]:hidden">
        {title}
        {tag ? <span className="text-xs font-normal text-soft-foreground">{tag}</span> : null}
        <ChevronDown className="ms-auto size-4.5 text-muted-foreground transition-transform duration-200 group-open:rotate-180" aria-hidden />
      </summary>
      <div className="grid gap-4 px-4 pt-1 pb-4">{children}</div>
    </details>
  );
}

/**
 * The values a picture can belong to, grouped by option type: the values in use of the product's
 * types that change the pictures (`has_images`, REQ14 5: colours by default, a screen size when the
 * owner ticks it; a storage size never). Linking a value of another type is refused by the server.
 */
function imageGroups(product: AdminProductDetail, types: AdminOptionType[]): ImageOptionGroup[] {
  return product.option_types.flatMap((used) => {
    const type = types.find((each) => each.id === used.option_type_id);
    if (!type?.has_images) return [];
    const ids = new Set(used.value_ids ?? []);
    const values = type.values.filter((value) => ids.has(value.id)).map((value) => ({ id: value.id, label: value.label, hex: value.color_hex ?? null }));
    return values.length > 0 ? [{ id: type.id, name: type.name_ar ?? "", values }] : [];
  });
}
