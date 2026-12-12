"use client";

import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { CircleCheck, LoaderCircle } from "lucide-react";
import { SortableList } from "@/components/admin/SortableList";
import { Button } from "@/components/admin/ui/button";
import { Input } from "@/components/admin/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/admin/ui/native-select";
import { Switch } from "@/components/admin/ui/switch";
import { ApiError } from "@/lib/api/errors";
import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useSaveVariants } from "../hooks";
import { BarcodeScanButton } from "./BarcodeScanButton";
import type { AdminProductDetail } from "../schemas";
import { buildUpdate, draftsOf, serverRowErrors, toMoney, type DraftField, type VariantDraft } from "../variants";

type RowErrors = Record<number, Partial<Record<DraftField, string>>>;

/**
 * The generated variants (SRS §6.5, §3): retail price, price before discount, wholesale price (owner),
 * availability, barcode and order (drag the handle: the first available one is the product's face,
 * SRS §2.5). "Apply to a value" fills the retail price of every variant with that value, then the
 * table is saved at once. Staff see prices read-only: the server refuses any price key from them.
 */
export function VariantsEditor({ product, canPrices }: { product: AdminProductDetail; canPrices: boolean }) {
  const t = useTranslations("Products.variants");
  const tScan = useTranslations("Products.scan");
  const router = useRouter();
  const ids = useId();
  const save = useSaveVariants(product.id);
  const saved = draftsOf(product.variants);
  const [drafts, setDrafts] = useState<VariantDraft[]>(saved);
  const [source, setSource] = useState(product);
  const [errors, setErrors] = useState<RowErrors>({});
  const [message, setMessage] = useState<{ kind: "error" | "saved" | "info"; text: string } | undefined>();
  const [refreshing, startRefresh] = useTransition();
  const busy = save.isPending || refreshing;
  const archived = product.variants.filter((variant) => variant.status === "archived").length;

  if (source !== product) {
    setSource(product);
    setDrafts(draftsOf(product.variants));
    setErrors({});
  }

  function edit(id: number, change: Partial<VariantDraft>) {
    setMessage(undefined);
    setDrafts((list) => list.map((draft) => (draft.id === id ? { ...draft, ...change } : draft)));
    const fields = Object.keys(change) as DraftField[];
    setErrors((all) => {
      const row = { ...all[id] };
      for (const field of fields) delete row[field];
      return { ...all, [id]: row };
    });
  }

  function submit() {
    setMessage(undefined);
    const result = buildUpdate(saved, drafts, canPrices);
    if ("errors" in result) {
      const translated: RowErrors = {};
      for (const [id, row] of Object.entries(result.errors)) {
        translated[Number(id)] = Object.fromEntries(
          Object.entries(row).map(([field, key]) => [field, t(`error.${key}` as Parameters<typeof t>[0])]),
        );
      }
      setErrors(translated);
      setMessage({ kind: "error", text: t("error.rows") });
      return;
    }
    if (result.variants.length === 0) {
      setMessage({ kind: "info", text: t("unchanged") });
      return;
    }
    setErrors({});
    save.mutate(result.variants, {
      onSuccess: () =>
        startRefresh(() => {
          setMessage({ kind: "saved", text: t("saved") });
          router.refresh();
        }),
      onError: (failure) => {
        const apiError = failure instanceof ApiError ? failure : new ApiError(0, null);
        const rows = serverRowErrors(apiError.fieldErrors, result.variants);
        if (Object.keys(rows).length) {
          setErrors(rows);
          setMessage({ kind: "error", text: t("error.rows") });
          return;
        }
        setMessage({ kind: "error", text: apiError.message || t("error.generic") });
        if (apiError.status === 401 || apiError.status === 404) startRefresh(() => router.refresh());
      },
    });
  }

  const money = (draft: VariantDraft, field: "retail_price" | "compare_at_price" | "wholesale_price") => {
    const error = errors[draft.id]?.[field];
    const inputId = `${ids}-${draft.id}-${field}`;
    return (
      <div className="grid min-w-0 content-start gap-1">
        <label htmlFor={inputId} className="text-xs font-medium text-soft-foreground">
          {t(field)}
        </label>
        {canPrices ? (
          <Input
            id={inputId}
            dir="ltr"
            inputMode="decimal"
            autoComplete="off"
            placeholder="0.00"
            value={draft[field]}
            aria-invalid={!!error}
            onChange={(event) => edit(draft.id, { [field]: event.target.value })}
            className="h-10 rounded-lg font-latin text-base tabular-nums md:text-base"
          />
        ) : (
          <span id={inputId} dir="ltr" className="flex h-10 items-center justify-end font-latin tabular-nums">
            {draft[field] ? formatPrice(draft[field]) : <span className="text-sm text-soft-foreground">{t("noPrice")}</span>}
          </span>
        )}
        {field === "wholesale_price" && canPrices ? (
          <span className="text-xs text-soft-foreground">
            {draft.effective_wholesale_price
              ? t("effective", { price: formatPrice(draft.effective_wholesale_price) })
              : t("effectiveNone")}
          </span>
        ) : null}
        {error ? <span className="text-xs text-destructive">{error}</span> : null}
      </div>
    );
  };

  return (
    <section id="variants" className="grid scroll-mt-20 gap-4 rounded-xl p-4 ring-1 ring-foreground/10 sm:p-5" aria-labelledby={`variants-${product.id}`}>
      <div>
        <h2 id={`variants-${product.id}`} className="text-base font-semibold">
          {t("title")} <span className="text-sm font-normal text-soft-foreground">({t("count", { count: drafts.length })})</span>
        </h2>
        {drafts.length > 1 ? <p className="mt-0.5 text-sm text-soft-foreground">{t("hint")}</p> : null}
        {canPrices ? null : <p className="mt-0.5 text-sm text-soft-foreground">{t("pricesStaff")}</p>}
      </div>

      {canPrices && product.option_types.length ? <ApplyToValue drafts={drafts} onApply={(id, price) => edit(id, { retail_price: price })} /> : null}

      <SortableList
        items={drafts.map((draft) => ({ ...draft, name_ar: draft.label }))}
        onReorder={(order) => {
          setMessage(undefined);
          setDrafts((list) => order.map((id) => list.find((draft) => draft.id === id)).filter((draft) => draft !== undefined));
        }}
        className="divide-y overflow-hidden rounded-lg ring-1 ring-foreground/10"
        itemClassName="flex items-stretch bg-card"
        renderItem={(draft, handle) => {
          const barcodeId = `${ids}-${draft.id}-barcode`;
          const barcodeError = errors[draft.id]?.barcode;
          return (
            <>
              {drafts.length > 1 ? handle : <span className="w-3 shrink-0" />}
              <div className="grid min-w-0 flex-1 gap-3 py-3 pe-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold">{draft.label}</p>
                  <label className="inline-flex cursor-pointer items-center gap-2 text-sm">
                    <Switch
                      checked={draft.is_available}
                      onCheckedChange={(checked) => edit(draft.id, { is_available: checked })}
                      aria-label={t("availableLabel", { name: draft.label })}
                    />
                    <span className={draft.is_available ? "font-medium" : "text-soft-foreground"}>
                      {draft.is_available ? t("available") : t("unavailable")}
                    </span>
                  </label>
                </div>
                <div className={cn("grid gap-3", canPrices ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-2 sm:grid-cols-3")}>
                  {money(draft, "retail_price")}
                  {money(draft, "compare_at_price")}
                  {canPrices ? money(draft, "wholesale_price") : null}
                  <div className="col-span-2 grid min-w-0 content-start gap-1 sm:col-span-1">
                    <label htmlFor={barcodeId} className="text-xs font-medium text-soft-foreground">
                      {t("barcode")}
                    </label>
                    <div className="flex gap-2">
                      <Input
                        placeholder={t("barcodePlaceholder")}
                        id={barcodeId}
                        dir="ltr"
                        inputMode="numeric"
                        autoComplete="off"
                        maxLength={20}
                        value={draft.barcode}
                        aria-invalid={!!barcodeError}
                        onChange={(event) => edit(draft.id, { barcode: event.target.value })}
                        className="h-10 min-w-0 rounded-lg font-mono text-base md:text-base"
                      />
                      <BarcodeScanButton
                        label={tScan("field", { name: draft.label })}
                        onDetected={(code) => edit(draft.id, { barcode: code })}
                      />
                    </div>
                    {barcodeError ? <span className="text-xs text-destructive">{barcodeError}</span> : null}
                  </div>
                </div>
              </div>
            </>
          );
        }}
      />

      {archived ? <p className="text-sm text-soft-foreground">{t("archived", { count: archived })}</p> : null}

      {message ? (
        <p
          role={message.kind === "error" ? "alert" : "status"}
          className={cn(
            "flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm/6",
            message.kind === "error" && "bg-destructive/10 text-destructive",
            message.kind === "saved" && "bg-success-soft font-medium text-success",
            message.kind === "info" && "bg-muted text-soft-foreground",
          )}
        >
          {message.kind === "saved" ? <CircleCheck className="size-4.5 shrink-0" aria-hidden /> : null}
          {message.text}
        </p>
      ) : null}

      <div className="flex justify-end">
        <Button type="button" disabled={busy} onClick={submit} className="h-11 w-full rounded-lg px-5 sm:w-auto">
          {busy ? <LoaderCircle className="size-4.5 animate-spin" aria-hidden /> : null}
          {busy ? t("saving") : t("save")}
        </Button>
      </div>
    </section>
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
