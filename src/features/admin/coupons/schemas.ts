import { z } from "zod";
import type { components } from "@/lib/api/schema";
import { damascusDay, damascusMoment } from "@/lib/damascus";

type Schemas = components["schemas"];
export type Coupon = Schemas["Coupon"];
export type CouponInput = Schemas["CouponInput"];
export type CouponUsage = Schemas["CouponUsage"];
export type AdminCategory = Schemas["AdminCategory"];

/** The contract's AdminPerPage maximum. */
export const COUPONS_PER_PAGE = 25;

/** List filters (SRS §6.9), read from the URL with the API's own param names. */
export type CouponsQuery = { q?: string; is_active?: boolean; page: number };

export function parseCouponsQuery(searchParams: Record<string, string | string[] | undefined>): CouponsQuery {
  const first = (key: string) => {
    const value = searchParams[key];
    return Array.isArray(value) ? value[0] : value;
  };
  const active = first("is_active");
  return {
    q: z.string().trim().min(1).max(40).optional().catch(undefined).parse(first("q")),
    is_active: active === "1" ? true : active === "0" ? false : undefined,
    page: z.coerce.number().int().min(1).catch(1).parse(first("page") ?? 1),
  };
}

/** The list URL: empty values left out, page 1 is the default. `is_active` travels as 1 / 0. */
export function couponsHref(query: Partial<CouponsQuery>): string {
  const params = new URLSearchParams();
  if (query.q) params.set("q", query.q);
  if (query.is_active !== undefined) params.set("is_active", query.is_active ? "1" : "0");
  if (query.page && query.page > 1) params.set("page", String(query.page));
  const search = params.toString();
  return search ? `/admin/coupons?${search}` : "/admin/coupons";
}

/**
 * Where a coupon stands in time at `now`: "ended" (its end passed), "upcoming" (its start is ahead)
 * or "running". From the coupon's own dates, for a badge only: the server decides if a code works.
 */
export function couponTiming(coupon: Coupon, now: string): "ended" | "upcoming" | "running" {
  const moment = Date.parse(now);
  if (coupon.ends_at && Date.parse(coupon.ends_at) < moment) return "ended";
  if (coupon.starts_at && Date.parse(coupon.starts_at) > moment) return "upcoming";
  return "running";
}

/** Usages of one coupon are paged in the coupon page's own URL. */
export function couponHref(id: number, page = 1): string {
  return page > 1 ? `/admin/coupons/${id}?page=${page}` : `/admin/coupons/${id}`;
}

/*
 * The coupon form (SRS §5.3). Limits are the contract's and the backend's (T17 notes); messages are
 * keys under Coupons.form. The server checks everything again and its 422 shows under the field.
 */
const money = /^\d{1,8}(\.\d{1,2})?$/;

/** The percentage, 1 to 90 with two decimals at most (also read by the live summary). */
export const pctSchema = z
  .string()
  .trim()
  .regex(money, "pctRange")
  .refine((value) => Number(value) >= 1 && Number(value) <= 90, "pctRange");

/** Letters and digits easy to read aloud and type: no O / 0 or I / 1. */
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/** A random 8-character code for the "generate" button; the server still refuses one already taken. */
export function randomCouponCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return Array.from(bytes, (byte) => CODE_ALPHABET[byte % CODE_ALPHABET.length]).join("");
}

export const couponFormSchema = z
  .object({
    code: z
      .string()
      .trim()
      .min(3, "codeLength")
      .max(40, "codeLength")
      .regex(/^[A-Za-z0-9-]+$/, "codeChars"),
    // A percentage or a fixed amount in dollars (REQ13 7); each needs only its own field.
    type: z.enum(["pct", "fixed"]),
    pct: z.string().trim(),
    amount: z.string().trim(),
    max_discount: z.string().trim(),
    // Retail prices only, or also approved traders on wholesale prices (REQ13 8).
    applies_to: z.enum(["retail", "all"]),
    starts_on: z.union([z.literal(""), z.iso.date()]),
    ends_on: z.union([z.literal(""), z.iso.date()]),
    max_uses: z.union([z.literal(""), z.string().regex(/^[1-9]\d{0,8}$/, "maxUses")]),
    once_per_customer: z.boolean(),
    min_subtotal: z.union([z.literal(""), z.string().trim().regex(money, "money")]),
    scope: z.enum(["all", "category"]),
    category_id: z.string(),
    is_active: z.boolean(),
  })
  .superRefine((v, context) => {
    if (v.type === "pct" && !pctSchema.safeParse(v.pct).success) context.addIssue({ code: "custom", path: ["pct"], message: "pctRange" });
    if (v.type === "fixed" && !(money.test(v.amount) && Number(v.amount) > 0)) context.addIssue({ code: "custom", path: ["amount"], message: "amount" });
    if (v.type === "pct" && v.max_discount !== "" && !(money.test(v.max_discount) && Number(v.max_discount) > 0)) {
      context.addIssue({ code: "custom", path: ["max_discount"], message: "money" });
    }
  })
  .refine((v) => v.scope === "all" || v.category_id !== "", { path: ["category_id"], message: "categoryRequired" })
  .refine((v) => !v.starts_on || !v.ends_on || v.starts_on <= v.ends_on, { path: ["ends_on"], message: "endsBeforeStart" });

export type CouponForm = z.infer<typeof couponFormSchema>;
export type CouponFormField = keyof CouponForm;

export const emptyCouponForm: CouponForm = {
  code: "",
  type: "pct",
  pct: "",
  amount: "",
  max_discount: "",
  applies_to: "retail",
  starts_on: "",
  ends_on: "",
  max_uses: "",
  once_per_customer: true, // SRS §5.3: on by default.
  min_subtotal: "",
  scope: "all",
  category_id: "",
  is_active: true,
};

export function couponToForm(coupon: Coupon): CouponForm {
  return {
    code: coupon.code ?? "",
    type: coupon.type ?? "pct",
    pct: coupon.pct ?? "",
    amount: coupon.amount ?? "",
    max_discount: coupon.max_discount ?? "",
    applies_to: coupon.applies_to ?? "retail",
    starts_on: coupon.starts_at ? damascusDay(coupon.starts_at) : "",
    ends_on: coupon.ends_at ? damascusDay(coupon.ends_at) : "",
    max_uses: coupon.max_uses ? String(coupon.max_uses) : "",
    once_per_customer: coupon.once_per_customer ?? true,
    min_subtotal: coupon.min_subtotal ?? "",
    scope: coupon.scope ?? "all",
    category_id: coupon.category_id ? String(coupon.category_id) : "",
    is_active: coupon.is_active ?? true,
  };
}

/** Which API field a form field fills: used to send only what changed and to place a 422 message. */
const apiField: Record<CouponFormField, keyof CouponInput> = {
  code: "code",
  type: "type",
  pct: "pct",
  amount: "amount",
  max_discount: "max_discount",
  applies_to: "applies_to",
  starts_on: "starts_at",
  ends_on: "ends_at",
  max_uses: "max_uses",
  once_per_customer: "once_per_customer",
  min_subtotal: "min_subtotal",
  scope: "scope",
  category_id: "category_id",
  is_active: "is_active",
};

export const formFieldOf = (field: string): CouponFormField | undefined =>
  (Object.keys(apiField) as CouponFormField[]).find((key) => apiField[key] === field);

/**
 * Form values to the request body. Dates are Damascus days (SRS §5.3): a coupon starts at the first
 * second of its first day and ends at the last second of its last day, sent with Damascus's offset.
 * `only` limits the body to the fields the admin changed: after a coupon is used, the backend refuses
 * changes to most fields, and sending a field the admin did not touch must never trip that.
 */
export function formToInput(form: CouponForm, only?: ReadonlySet<CouponFormField>): CouponInput {
  const all: CouponInput = {
    code: form.code.trim(),
    type: form.type,
    pct: form.type === "pct" ? form.pct.trim() : null,
    amount: form.type === "fixed" ? form.amount.trim() : null,
    max_discount: form.type === "pct" && form.max_discount ? form.max_discount.trim() : null,
    applies_to: form.applies_to,
    starts_at: form.starts_on ? damascusMoment(form.starts_on, "00:00:00") : null,
    ends_at: form.ends_on ? damascusMoment(form.ends_on, "23:59:59") : null,
    max_uses: form.max_uses ? Number(form.max_uses) : null,
    once_per_customer: form.once_per_customer,
    min_subtotal: form.min_subtotal ? form.min_subtotal.trim() : null,
    scope: form.scope,
    category_id: form.scope === "category" && form.category_id ? Number(form.category_id) : null,
    is_active: form.is_active,
  };
  if (!only) return all;

  const body: Record<string, unknown> = {};
  for (const field of only) body[apiField[field]] = all[apiField[field]];
  // The discount travels whole: its type with the percentage, the amount and the cap.
  if (["type", "pct", "amount", "max_discount"].some((field) => only.has(field as CouponFormField))) {
    for (const field of ["type", "pct", "amount", "max_discount"] as const) body[field] = all[field];
  }
  // The category travels with its scope, so the pair always reaches the server together.
  if (only.has("scope") || only.has("category_id")) {
    body.scope = all.scope;
    body.category_id = all.category_id;
  }
  return body as CouponInput;
}
