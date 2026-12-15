"use client";

import { useId, useState } from "react";
import { useTranslations } from "next-intl";
import { SortableList } from "@/components/admin/SortableList";
import { Button } from "@/components/admin/ui/button";
import { Input } from "@/components/admin/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/admin/ui/native-select";
import { Switch } from "@/components/admin/ui/switch";
import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";
import { BarcodeScanButton } from "./BarcodeScanButton";
import type { AdminProductDetail } from "../schemas";
import { toMoney, type DraftField, type VariantDraft } from "../variants";

export type RowErrors = Record<number, Partial<Record<DraftField, string>>>;

type EditProps = {
  canPrices: boolean;
  errors: RowErrors;
  onEdit: (id: number, change: Partial<VariantDraft>) => void;
};

/**
 * One price of a variant: an input for the owner, read only for staff (the server refuses any price
 * key from them). The wholesale price also shows the price a trader really pays.
 */
export function MoneyField({
  draft,
  field,
  canPrices,
  error,
  onEdit,
  label,
  hint,
  required,
  disabled,
}: {
  draft: VariantDraft;
  field: "retail_price" | "compare_at_price" | "wholesale_price";
  canPrices: boolean;
  error?: string;
  onEdit: EditProps["onEdit"];
  label?: string;
  hint?: string;
  /** Shows the red star (the retail price is a publish condition). */
  required?: boolean;
  disabled?: boolean;
}) {
  const t = useTranslations("Products.variants");
  const inputId = `variant-${draft.id}-${field}`;
  return (
    <div className="grid min-w-0 content-start gap-1">
      <label htmlFor={inputId} className="text-xs font-medium text-soft-foreground">
        {label ?? t(field)}
        {required ? (
          <span aria-hidden className="text-destructive">
            {" "}*
          </span>
        ) : null}
      </label>
      {canPrices ? (
        <div dir="ltr" className="relative">
          <span aria-hidden className="pointer-events-none absolute inset-y-0 start-3 flex items-center font-latin text-soft-foreground">
            $
          </span>
          <Input
            id={inputId}
            dir="ltr"
            inputMode="decimal"
            autoComplete="off"
            placeholder="0.00"
            value={draft[field]}
            disabled={disabled}
            aria-invalid={!!error}
            onChange={(event) => onEdit(draft.id, { [field]: event.target.value })}
            className="h-10 rounded-lg ps-7 font-latin text-base tabular-nums md:text-base"
          />
        </div>
      ) : (
        <span id={inputId} dir="ltr" className="flex h-10 items-center justify-end font-latin tabular-nums">
          {draft[field] ? formatPrice(draft[field]) : <span className="text-sm text-soft-foreground">{t("noPrice")}</span>}
        </span>
      )}
      {hint ? <span className="text-xs text-soft-foreground">{hint}</span> : null}
      {/* The price a trader really pays (typed, or from the category's percentage). Nothing when there is none. */}
      {field === "wholesale_price" && canPrices && !disabled && draft.effective_wholesale_price ? (
        <span className="text-xs text-soft-foreground">{t("effective", { price: formatPrice(draft.effective_wholesale_price) })}</span>
      ) : null}
      {error ? <span className="text-xs text-destructive">{error}</span> : null}
    </div>
  );
}

/**
 * A variant's pieces in stock (REQ11). The owner types it (prices.manage); staff read it. Empty: not
 * tracked. Confirming an order takes from it and zero makes the variant unavailable; cancelling gives
 * it back. The store never sees the number.
 */
export function StockField({ draft, canPrices, error, onEdit }: { draft: VariantDraft; canPrices: boolean; error?: string; onEdit: EditProps["onEdit"] }) {
  const t = useTranslations("Products.variants");
  const inputId = `variant-${draft.id}-stock`;
  const zero = draft.stock_qty.trim() === "0";
  return (
    <div className="grid min-w-0 content-start gap-1">
      <label htmlFor={inputId} className="text-xs font-medium text-soft-foreground">
        {t("stock")}
      </label>
      {canPrices ? (
        <Input
          id={inputId}
          dir="ltr"
          inputMode="numeric"
          autoComplete="off"
          placeholder={t("stockPlaceholder")}
          maxLength={7}
          value={draft.stock_qty}
          aria-invalid={!!error}
          aria-describedby={`${inputId}-hint`}
          onChange={(event) => onEdit(draft.id, { stock_qty: event.target.value })}
          className="ph-arabic h-10 rounded-lg font-latin text-base tabular-nums md:text-base"
        />
      ) : (
        <span id={inputId} className="flex h-10 items-center font-latin tabular-nums">
          {draft.stock_qty === "" ? <span className="font-sans text-sm text-soft-foreground">{t("stockNone")}</span> : draft.stock_qty}
        </span>
      )}
      <span id={`${inputId}-hint`} className={cn("text-xs", zero ? "font-medium text-danger" : "text-soft-foreground")}>
        {zero ? t("stockZero") : draft.stock_qty === "" ? t("stockEmptyHint") : t("stockHint")}
      </span>
      {error ? <span className="text-xs text-destructive">{error}</span> : null}
    </div>
  );
}

/** A variant's box barcode, typed or scanned with the camera. Not a price: staff edit it too. */
export function BarcodeField({ draft, error, onEdit }: { draft: VariantDraft; error?: string; onEdit: EditProps["onEdit"] }) {
  const t = useTranslations("Products.variants");
  const tScan = useTranslations("Products.scan");
  const inputId = `variant-${draft.id}-barcode`;
  return (
    <div className="grid min-w-0 content-start gap-1">
      <label htmlFor={inputId} className="text-xs font-medium text-soft-foreground">
        {t("barcode")}
      </label>
      {/* LTR wrapper: digits read left to right and the scan button sits at the field's right end. */}
      <div dir="ltr" className="relative">
        <Input
          placeholder={t("barcodePlaceholder")}
          id={inputId}
          dir="ltr"
          inputMode="numeric"
          autoComplete="off"
          maxLength={20}
          value={draft.barcode}
          aria-invalid={!!error}
          onChange={(event) => onEdit(draft.id, { barcode: event.target.value })}
          className="ph-arabic h-10 min-w-0 rounded-lg px-11 text-base tabular-nums md:text-base"
        />
        <BarcodeScanButton
          label={tScan("field", { name: draft.label })}
          onDetected={(code) => onEdit(draft.id, { barcode: code })}
          className="absolute end-1 top-1/2 size-8 -translate-y-1/2 border-0 bg-transparent text-primary shadow-none hover:bg-primary/5"
        />
      </div>
      {error ? <span className="text-xs text-destructive">{error}</span> : null}
    </div>
  );
}

/**
 * The prices of a product with no options (one variant): retail, before discount, stock and the barcode in
 * a row. The wholesale price sits in the wholesale settings box; availability in the card's title row.
 */
export function SingleVariantFields({ draft, canPrices, errors, onEdit }: EditProps & { draft: VariantDraft }) {
  const t = useTranslations("Products.variants");
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      <MoneyField draft={draft} field="retail_price" required canPrices={canPrices} error={errors[draft.id]?.retail_price} onEdit={onEdit} />
      <MoneyField
        draft={draft}
        field="compare_at_price"
        hint={canPrices ? t("compareHint") : undefined}
        canPrices={canPrices}
        error={errors[draft.id]?.compare_at_price}
        onEdit={onEdit}
      />
      <StockField draft={draft} canPrices={canPrices} error={errors[draft.id]?.stock_qty} onEdit={onEdit} />
      <div className="col-span-2 sm:col-span-1">
        <BarcodeField draft={draft} error={errors[draft.id]?.barcode} onEdit={onEdit} />
      </div>
    </div>
  );
}

/**
 * The generated variants (SRS §6.5, §3): retail price, price before discount, wholesale price (owner),
 * availability, stock (owner), barcode and order (drag the handle: the first available one is the product's face,
 * SRS §2.5). "Apply to a value" fills the retail price of every variant with that value. Nothing is
 * saved here: the page's save button sends the changes.
 */
export function VariantsTable({
  product,
  drafts,
  canPrices,
  errors,
  onEdit,
  onReorder,
}: EditProps & { product: AdminProductDetail; drafts: VariantDraft[]; onReorder: (order: number[]) => void }) {
  const t = useTranslations("Products.variants");
  const archived = product.variants.filter((variant) => variant.status === "archived").length;

  return (
    <div className="grid gap-3">
      <div>
        <p className="font-semibold">
          {t("title")} <span className="text-sm font-normal text-soft-foreground">({t("count", { count: drafts.length })})</span>
        </p>
        {drafts.length > 1 ? <p className="mt-0.5 text-sm text-soft-foreground">{t("hint")}</p> : null}
        {canPrices ? null : <p className="mt-0.5 text-sm text-soft-foreground">{t("pricesStaff")}</p>}
      </div>

      {canPrices && product.option_types.length ? <ApplyToValue drafts={drafts} onApply={(id, price) => onEdit(id, { retail_price: price })} /> : null}

      <SortableList
        items={drafts.map((draft) => ({ ...draft, name_ar: draft.label }))}
        onReorder={onReorder}
        className="divide-y overflow-hidden rounded-lg ring-1 ring-foreground/10"
        itemClassName="flex items-stretch bg-card"
        renderItem={(draft, handle) => (
          <>
            {drafts.length > 1 ? handle : <span className="w-3 shrink-0" />}
            <div className="grid min-w-0 flex-1 gap-3 py-3 pe-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold">{draft.label}</p>
                <label className="inline-flex cursor-pointer items-center gap-2 text-sm">
                  <Switch
                    checked={draft.is_available}
                    onCheckedChange={(checked) => onEdit(draft.id, { is_available: checked })}
                    aria-label={t("availableLabel", { name: draft.label })}
                  />
                  <span className={draft.is_available ? "font-medium" : "text-soft-foreground"}>
                    {draft.is_available ? t("available") : t("unavailable")}
                  </span>
                </label>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <MoneyField draft={draft} field="retail_price" canPrices={canPrices} error={errors[draft.id]?.retail_price} onEdit={onEdit} />
                <MoneyField draft={draft} field="compare_at_price" canPrices={canPrices} error={errors[draft.id]?.compare_at_price} onEdit={onEdit} />
                {canPrices ? (
                  <MoneyField draft={draft} field="wholesale_price" canPrices={canPrices} error={errors[draft.id]?.wholesale_price} onEdit={onEdit} />
                ) : null}
                <StockField draft={draft} canPrices={canPrices} error={errors[draft.id]?.stock_qty} onEdit={onEdit} />
                <div className={canPrices ? "col-span-2" : "col-span-2 sm:col-span-1"}>
                  <BarcodeField draft={draft} error={errors[draft.id]?.barcode} onEdit={onEdit} />
                </div>
              </div>
            </div>
          </>
        )}
      />

      {archived ? <p className="text-sm text-soft-foreground">{t("archived", { count: archived })}</p> : null}
    </div>
  );
}

/**
 * "Apply the price to every variant of this value" (SRS §6.5): fills the typed retail price in the
 * table for every variant holding the value. Nothing is saved until "save the variants".
 */
function ApplyToValue({ drafts, onApply }: { drafts: VariantDraft[]; onApply: (variantId: number, price: string) => void }) {
  const t = useTranslations("Products.variants.apply");
  const tError = useTranslations("Products.variants.error");
  const ids = useId();
  const [valueId, setValueId] = useState("");
  const [price, setPrice] = useState("");
  const [note, setNote] = useState<{ error: boolean; text: string } | undefined>();

  // The values the variants use, each once, in the variants' order.
  const values = new Map<number, string>();
  for (const draft of drafts) {
    draft.valueIds.forEach((id, index) => {
      if (!values.has(id)) values.set(id, draft.valueNames[index] ?? "");
    });
  }

  function apply() {
    const money = toMoney(price);
    if (!money || !valueId) {
      setNote({ error: true, text: tError("money") });
      return;
    }
    const targets = drafts.filter((draft) => draft.valueIds.includes(Number(valueId)));
    for (const draft of targets) onApply(draft.id, money);
    setNote({ error: false, text: t("done", { count: targets.length }) });
  }

  return (
    <div className="grid gap-2 rounded-lg bg-muted/50 p-3">
      <p className="text-sm font-semibold">{t("title")}</p>
      <div className="flex flex-wrap items-end gap-2">
        <label className="grid min-w-0 flex-1 basis-40 gap-1">
          <span className="text-xs font-medium text-soft-foreground">{t("value")}</span>
          <NativeSelect
            value={valueId}
            onChange={(event) => setValueId(event.target.value)}
            className="w-full [&_select]:h-10 [&_select]:rounded-lg [&_select]:bg-background [&_select]:text-base"
          >
            <NativeSelectOption value="">{t("pick")}</NativeSelectOption>
            {[...values].map(([id, name]) => (
              <NativeSelectOption key={id} value={String(id)}>
                {name}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </label>
        <label htmlFor={`${ids}-price`} className="grid min-w-0 flex-1 basis-32 gap-1">
          <span className="text-xs font-medium text-soft-foreground">{t("price")}</span>
          <Input
            id={`${ids}-price`}
            dir="ltr"
            inputMode="decimal"
            autoComplete="off"
            placeholder="0.00"
            value={price}
            onChange={(event) => setPrice(event.target.value)}
            className="h-10 rounded-lg bg-background font-latin text-base md:text-base"
          />
        </label>
        <Button type="button" variant="outline" className="h-10 rounded-lg bg-background px-4" onClick={apply}>
          {t("button")}
        </Button>
      </div>
      {note ? (
        <p role={note.error ? "alert" : "status"} className={cn("text-sm", note.error ? "text-destructive" : "text-soft-foreground")}>
          {note.text}
        </p>
      ) : null}
    </div>
  );
}
