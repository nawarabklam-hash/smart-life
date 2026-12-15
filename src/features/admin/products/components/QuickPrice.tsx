"use client";

import { useState, useTransition, type FormEvent, type KeyboardEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Check, LoaderCircle, Plus } from "lucide-react";
import { useToast } from "@/components/admin/Toast";
import { ApiError } from "@/lib/api/errors";
import { formatPrice } from "@/lib/format";
import { useSaveVariantsOf } from "../hooks";
import type { AdminProductListItem } from "../schemas";
import { toMoney, type VariantUpdate } from "../variants";

const field =
  "h-8 w-24 rounded-md border border-input bg-background px-2 font-latin text-sm tabular-nums placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none aria-invalid:border-destructive";

/**
 * The price column. With a price: the retail price, and the wholesale price under it for the owner. Without one:
 * - the owner, one variant: two fields right in the row (retail, optional wholesale). Enter saves,
 *   Tab goes on to the next row's field; the page refreshes so the badge and tab counts follow.
 * - the owner, several variants: a link to the product's variants table.
 * - staff: "no price" (prices need prices.manage, SRS §6.1).
 */
export function QuickPrice({ product, canPrices }: { product: AdminProductListItem; canPrices: boolean }) {
  const t = useTranslations("Products");
  if (product.display_retail_price) {
    return (
      <span className="inline-grid justify-items-start">
        <span dir="ltr" className="font-latin font-semibold tabular-nums">
          {formatPrice(product.display_retail_price)}
        </span>
        {/* The owner only: the field is absent for staff (REQ11). A missing one is a quiet dash. */}
        {canPrices ? (
          <span className="text-xs text-soft-foreground">
            {t("wholesaleLabel")}{" "}
            {product.display_wholesale_price ? (
              <bdi dir="ltr" className="font-latin tabular-nums">
                {formatPrice(product.display_wholesale_price)}
              </bdi>
            ) : (
              <span className="text-empty-value">—</span>
            )}
          </span>
        ) : null}
      </span>
    );
  }
  if (!canPrices) return <span className="text-sm text-soft-foreground">{t("noPrice")}</span>;
  if (product.single_variant_id) return <PriceFields product={product} variantId={product.single_variant_id} />;
  return (
    <Link
      href={`/admin/products/${product.id}#variants`}
      onClick={(event) => event.stopPropagation()}
      className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
    >
      <Plus className="size-4" aria-hidden />
      {t("addPrice")}
    </Link>
  );
}

/** Tab from the wholesale field jumps to the next row's retail field, when there is one (owner's design). */
function nextRowOnTab(event: KeyboardEvent<HTMLInputElement>) {
  if (event.key !== "Tab" || event.shiftKey) return;
  const fields = [...document.querySelectorAll<HTMLInputElement>("input[data-quick-price]")].filter((input) => input.offsetParent !== null);
  const next = fields.find((input) => event.currentTarget.compareDocumentPosition(input) & Node.DOCUMENT_POSITION_FOLLOWING);
  if (!next) return;
  event.preventDefault();
  next.focus();
}

function PriceFields({ product, variantId }: { product: AdminProductListItem; variantId: number }) {
  const t = useTranslations("Products.quickPrice");
  const router = useRouter();
  const toast = useToast();
  const save = useSaveVariantsOf();
  const [retail, setRetail] = useState("");
  const [wholesale, setWholesale] = useState("");
  const [error, setError] = useState<string>();
  const [refreshing, startRefresh] = useTransition();
  const busy = save.isPending || refreshing;

  function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    const retailPrice = toMoney(retail);
    const wholesalePrice = toMoney(wholesale);
    if (!retailPrice || wholesalePrice === undefined) {
      setError(t("invalid"));
      return;
    }
    setError(undefined);
    const update: VariantUpdate = { id: variantId, retail_price: retailPrice };
    if (wholesalePrice) update.wholesale_price = wholesalePrice;
    save.mutate(
      { id: product.id, variants: [update] },
      {
        onSuccess: () => {
          toast.show({ kind: "success", text: t("saved", { name: product.name_ar }) });
          startRefresh(() => router.refresh());
        },
        onError: (failure) => {
          const apiError = failure instanceof ApiError ? failure : new ApiError(0, null);
          setError(apiError.message || t("error"));
        },
      },
    );
  }

  return (
    <form onSubmit={submit} onClick={(event) => event.stopPropagation()} className="grid gap-1">
      <span className="flex items-end gap-2">
        <label className="grid gap-0.5 text-xs text-soft-foreground">
          {t("retail")}
          <input
            inputMode="decimal"
            autoComplete="off"
            data-quick-price=""
            value={retail}
            onChange={(event) => setRetail(event.target.value)}
            placeholder={t("placeholder")}
            aria-label={t("retailLabel", { name: product.name_ar })}
            aria-invalid={error ? true : undefined}
            disabled={busy}
            className={field}
          />
        </label>
        <label className="grid gap-0.5 text-xs text-soft-foreground">
          {t("wholesale")}
          <input
            inputMode="decimal"
            autoComplete="off"
            value={wholesale}
            onChange={(event) => setWholesale(event.target.value)}
            onKeyDown={nextRowOnTab}
            placeholder={t("placeholder")}
            aria-label={t("wholesaleLabel", { name: product.name_ar })}
            disabled={busy}
            className={field}
          />
        </label>
        {/* Out of the Tab order: Enter saves, Tab moves on to the next row. */}
        <button
          type="submit"
          tabIndex={-1}
          disabled={busy || !retail.trim()}
          aria-label={t("save")}
          title={t("save")}
          className="flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground transition-colors duration-200 hover:bg-primary/90 disabled:opacity-50"
        >
          {busy ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : <Check className="size-4" aria-hidden />}
        </button>
      </span>
      {error ? (
        <span role="alert" className="text-xs text-destructive">
          {error}
        </span>
      ) : null}
    </form>
  );
}
