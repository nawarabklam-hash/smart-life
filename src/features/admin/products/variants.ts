import type { components } from "@/lib/api/schema";
import { isBarcode, normalizeBarcode } from "@/lib/barcode";
import type { AdminProductDetail } from "./schemas";

type Schemas = components["schemas"];
export type AdminVariant = Schemas["AdminVariant"];
export type VariantUpdate = Schemas["AdminVariantUpdate"];
export type AdminOptionType = Schemas["AdminOptionType"];
export type Money = Schemas["Money"];

/* Options and variants of a product (SRS §6.5, §2.5). Pure helpers, no React. */

/* ───────────── Options ───────────── */

/** The product's chosen types, in their position, each with its chosen value ids. */
export type OptionPick = { option_type_id: number; value_ids: number[] };

export function picksOf(product: AdminProductDetail): OptionPick[] {
  return [...product.option_types]
    .sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
    .map((type) => ({ option_type_id: type.option_type_id ?? 0, value_ids: [...(type.value_ids ?? [])] }));
}

/** Same types in the same order with the same value sets (value order inside a type does not matter). */
export function samePicks(a: OptionPick[], b: OptionPick[]): boolean {
  if (a.length !== b.length) return false;
  return a.every((pick, index) => {
    const other = b[index];
    if (!other || other.option_type_id !== pick.option_type_id || other.value_ids.length !== pick.value_ids.length) return false;
    return pick.value_ids.every((id) => other.value_ids.includes(id));
  });
}

/** The contract allows two option types per product at most (SRS §2.5). */
export const MAX_OPTION_TYPES = 2;

/* ───────────── Money ───────────── */

const moneyInput = /^\d{1,8}(\.\d{1,2})?$/;

/**
 * A typed price to the API's form ("1000" -> "1000.00", "4.5" -> "4.50"): only zeros are added,
 * nothing is rounded or computed. Empty is null (no price). Undefined: not a valid price.
 */
export function toMoney(typed: string): Money | null | undefined {
  const value = typed.trim();
  if (value === "") return null;
  if (!moneyInput.test(value)) return undefined;
  const [whole, fraction = ""] = value.split(".");
  const money = `${whole}.${fraction.padEnd(2, "0")}`;
  return /^0+\.00$/.test(money) ? undefined : money;
}

export const moneyText = (value: Money | null | undefined) => value ?? "";

/* ───────────── The variants table ───────────── */

/** One editable row: texts as typed, the rest as on the server. */
export type VariantDraft = {
  id: number;
  label: string;
  valueIds: number[];
  /** The values' Arabic names, in the same order as valueIds. */
  valueNames: string[];
  retail_price: string;
  compare_at_price: string;
  wholesale_price: string;
  effective_wholesale_price: Money | null;
  barcode: string;
  is_available: boolean;
  /** Pieces left as typed; empty: stock not tracked (REQ11). */
  stock_qty: string;
};

export type DraftField = "retail_price" | "compare_at_price" | "wholesale_price" | "barcode" | "stock_qty";

/** The contract's stock_qty limit. */
export const MAX_STOCK = 1_000_000;

/** A typed stock to the API's value: empty is null (not tracked), a whole number 0 to 1,000,000, else undefined. */
export function toStock(typed: string): number | null | undefined {
  const value = typed.trim();
  if (value === "") return null;
  if (!/^\d{1,7}$/.test(value)) return undefined;
  const number = Number(value);
  return number <= MAX_STOCK ? number : undefined;
}

export function draftsOf(variants: AdminVariant[]): VariantDraft[] {
  return variants
    .filter((variant) => variant.status === "active")
    .map((variant) => ({
      id: variant.id,
      label: variant.label_ar,
      valueIds: variant.values.map((value) => value.option_value_id ?? 0),
      valueNames: variant.values.map((value) => value.name_ar ?? ""),
      retail_price: moneyText(variant.retail_price),
      compare_at_price: moneyText(variant.compare_at_price),
      wholesale_price: moneyText(variant.wholesale_price),
      effective_wholesale_price: variant.effective_wholesale_price ?? null,
      barcode: variant.barcode ?? "",
      is_available: variant.is_available,
      stock_qty: variant.stock_qty === null || variant.stock_qty === undefined ? "" : String(variant.stock_qty),
    }));
}

/** What can be typed or switched in a row. */
const editable = ["retail_price", "compare_at_price", "wholesale_price", "barcode", "stock_qty", "is_available"] as const;

const sameOrder = (a: VariantDraft[], b: VariantDraft[]) => a.length === b.length && a.every((row, index) => row.id === b[index]?.id);

/**
 * The rows after the server sent a new copy (`next`): what was edited since `from` stays, everything
 * else follows the server. A dragged order stays while the variants are the same ones.
 */
export function rebaseDrafts(from: VariantDraft[], now: VariantDraft[], next: VariantDraft[]): VariantDraft[] {
  const before = new Map(from.map((row) => [row.id, row]));
  const mine = new Map(now.map((row) => [row.id, row]));
  const rows = next.map((row) => {
    const old = before.get(row.id);
    const typed = mine.get(row.id);
    if (!old || !typed) return row;
    const kept = Object.fromEntries(editable.filter((field) => typed[field] !== old[field]).map((field) => [field, typed[field]]));
    return { ...row, ...kept };
  });
  if (sameOrder(from, now) || now.length !== next.length) return rows;
  const byId = new Map(rows.map((row) => [row.id, row]));
  const ordered = now.map((row) => byId.get(row.id)).filter((row) => row !== undefined);
  return ordered.length === rows.length ? ordered : rows;
}

/** Field errors by row id, as message keys under Products.variants.error. */
export type DraftErrors = Record<number, Partial<Record<DraftField, string>>>;

/**
 * The PUT body: for each row only what changed, the order as `sort` when it changed. Prices are left
 * out entirely without prices.manage (the server refuses the whole request otherwise).
 * Returns the client-side errors instead when a typed value is not valid.
 */
export function buildUpdate(
  saved: VariantDraft[],
  drafts: VariantDraft[],
  canPrices: boolean,
): { variants: VariantUpdate[] } | { errors: DraftErrors } {
  const errors: DraftErrors = {};
  const variants: VariantUpdate[] = [];
  const orderChanged = drafts.some((draft, index) => saved[index]?.id !== draft.id);

  drafts.forEach((draft, index) => {
    const before = saved.find((row) => row.id === draft.id);
    if (!before) return;
    const update: VariantUpdate = { id: draft.id };
    const rowErrors: Partial<Record<DraftField, string>> = {};

    if (canPrices) {
      for (const field of ["retail_price", "compare_at_price", "wholesale_price"] as const) {
        if (draft[field].trim() === before[field]) continue;
        const money = toMoney(draft[field]);
        if (money === undefined) rowErrors[field] = "money";
        else update[field] = money;
      }
      // Stock is the owner's, like prices (prices.manage, REQ11). Changing it sets availability on the
      // server (0: unavailable, more: available) unless the switch changed too.
      if (draft.stock_qty.trim() !== before.stock_qty) {
        const stock = toStock(draft.stock_qty);
        if (stock === undefined) rowErrors.stock_qty = "stock";
        else update.stock_qty = stock;
      }
    }
    // Spaces and dashes go, as the server's BarcodeNormalizer does (TD §4.13).
    const barcode = normalizeBarcode(draft.barcode);
    if (barcode !== before.barcode) {
      if (barcode !== "" && !isBarcode(barcode)) rowErrors.barcode = "barcode";
      else update.barcode = barcode === "" ? null : barcode;
    }
    if (draft.is_available !== before.is_available) update.is_available = draft.is_available;
    if (orderChanged) update.sort = index;

    if (Object.keys(rowErrors).length) errors[draft.id] = rowErrors;
    else if (Object.keys(update).length > 1) variants.push(update);
  });

  return Object.keys(errors).length ? { errors } : { variants };
}

/** "variants.3.retail_price" from a 422, back to the row and field it names in the sent body. */
export function serverRowErrors(fieldErrors: Record<string, string[]>, sent: VariantUpdate[]): Record<number, Partial<Record<DraftField, string>>> {
  const rows: Record<number, Partial<Record<DraftField, string>>> = {};
  for (const [key, messages] of Object.entries(fieldErrors)) {
    const match = /^variants\.(\d+)\.(retail_price|compare_at_price|wholesale_price|barcode|stock_qty)$/.exec(key);
    const row = match ? sent[Number(match[1])] : undefined;
    if (!match || !row || !messages[0]) continue;
    rows[row.id] = { ...rows[row.id], [match[2] as DraftField]: messages[0] };
  }
  return rows;
}
