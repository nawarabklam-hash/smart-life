import { z } from "zod";
import type { components } from "@/lib/api/schema";

type Schemas = components["schemas"];
export type StoreSettings = Schemas["StoreSettings"];
export type PaymentSettings = Schemas["PaymentSettings"];
export type ShamcashSettings = Schemas["ShamcashSettings"];
export type ExchangeRateSettings = Schemas["ExchangeRateSettings"];

/*
 * The settings forms (SRS §6.12, FX1). Limits are the backend's (its Settings requests); messages are
 * keys under Settings.error. The server checks everything again and its 422 shows under the field.
 */

const text = (max: number) => z.string().trim().max(max, "tooLong");
const optionalHttps = z
  .string()
  .trim()
  .max(255, "tooLong")
  .refine((value) => value === "" || /^https:\/\/\S+\.\S+/.test(value), "url");
const coordinate = (limit: number, message: "lat" | "lng") =>
  z
    .string()
    .trim()
    .refine((value) => value === "" || (/^-?\d+(\.\d+)?$/.test(value) && Math.abs(Number(value)) <= limit), message);

export const socialNetworks = ["facebook", "instagram", "telegram", "tiktok", "youtube"] as const;
export type SocialNetwork = (typeof socialNetworks)[number];

export const storeFormSchema = z
  .object({
    name_ar: z.string().trim().min(1, "required").max(120, "tooLong"),
    name_en: text(120),
    logo_path: z.string(),
    whatsapp: z
      .string()
      .trim()
      .refine((value) => value === "" || /^\d{8,15}$/.test(value), "whatsapp"),
    phone: text(30),
    address_ar: text(255),
    address_en: text(255),
    email: z
      .string()
      .trim()
      .max(190, "tooLong")
      .refine((value) => value === "" || z.email().safeParse(value).success, "email"),
    // Edited on the contact page; carried here because the group is saved whole (REQ13 15).
    hours_ar: z.string(),
    hours_en: z.string(),
    map_url: z.string(),
    lat: coordinate(90, "lat"),
    lng: coordinate(180, "lng"),
    social: z.object(Object.fromEntries(socialNetworks.map((network) => [network, optionalHttps])) as Record<SocialNetwork, typeof optionalHttps>),
  })
  .superRefine((value, context) => {
    if ((value.lat === "") !== (value.lng === "")) {
      context.addIssue({ code: "custom", path: [value.lat === "" ? "lat" : "lng"], message: "mapBoth" });
    }
  });
export type StoreForm = z.infer<typeof storeFormSchema>;

export function storeToForm(store: StoreSettings): StoreForm {
  return {
    name_ar: store.name_ar ?? "",
    name_en: store.name_en ?? "",
    logo_path: store.logo_path ?? "",
    whatsapp: store.whatsapp ?? "",
    phone: store.phone ?? "",
    address_ar: store.address_ar ?? "",
    address_en: store.address_en ?? "",
    email: store.email ?? "",
    hours_ar: store.hours_ar ?? "",
    hours_en: store.hours_en ?? "",
    map_url: store.map_url ?? "",
    lat: store.map?.lat === undefined || store.map?.lat === null ? "" : String(store.map.lat),
    lng: store.map?.lng === undefined || store.map?.lng === null ? "" : String(store.map.lng),
    social: Object.fromEntries(socialNetworks.map((network) => [network, store.social?.[network] ?? ""])) as Record<SocialNetwork, string>,
  };
}

const orNull = (value: string) => (value.trim() === "" ? null : value.trim());

/** The whole group, as PUT /admin/settings/store expects it: empty fields become null, empty links are left out. */
export function storeFormToInput(form: StoreForm): StoreSettings {
  const social = Object.fromEntries(socialNetworks.flatMap((network) => (form.social[network] ? [[network, form.social[network].trim()]] : [])));
  return {
    name_ar: form.name_ar.trim(),
    name_en: orNull(form.name_en),
    logo_path: orNull(form.logo_path),
    whatsapp: orNull(form.whatsapp),
    phone: orNull(form.phone),
    address_ar: orNull(form.address_ar),
    address_en: orNull(form.address_en),
    email: orNull(form.email),
    hours_ar: orNull(form.hours_ar),
    hours_en: orNull(form.hours_en),
    map_url: orNull(form.map_url),
    map: form.lat && form.lng ? { lat: Number(form.lat), lng: Number(form.lng) } : null,
    social,
  };
}

const noHtml = (max: number) =>
  z
    .string()
    .trim()
    .max(max, "tooLong")
    .refine((value) => !/<[^>]*>/.test(value), "html");

export const shamcashFormSchema = z.object({
  // Required only while Sham Cash is on (checked with the payment switch, paymentFormSchema).
  account_number: z.string().trim().max(64, "tooLong").refine((value) => value === "" || value.length >= 4, "tooShort"),
  account_name: z.string().trim().max(100, "tooLong").refine((value) => value === "" || value.length >= 2, "tooShort"),
  qr_path: z.string(),
  instructions_ar: noHtml(1000),
  instructions_en: noHtml(1000),
});
export type ShamcashForm = z.infer<typeof shamcashFormSchema>;

export function shamcashToForm(settings: ShamcashSettings): ShamcashForm {
  return {
    account_number: settings.account_number ?? "",
    account_name: settings.account_name ?? "",
    qr_path: settings.qr_path ?? "",
    instructions_ar: settings.instructions_ar ?? "",
    instructions_en: settings.instructions_en ?? "",
  };
}

export function shamcashFormToInput(form: ShamcashForm): ShamcashSettings {
  return {
    account_number: form.account_number.trim(),
    account_name: form.account_name.trim(),
    qr_path: orNull(form.qr_path),
    instructions_ar: orNull(form.instructions_ar),
    instructions_en: orNull(form.instructions_en),
  };
}

/** Up to 2 decimals, as the backend's decimal:0,2. Never rounded here. */
const decimal = /^\d{1,6}(\.\d{1,2})?$/;
const signedDecimal = /^-?\d{1,2}(\.\d{1,2})?$/;
const rateOk = (value: string) => decimal.test(value) && Number(value) >= 1 && Number(value) <= 100000;

export const exchangeFormSchema = z
  .object({
    mode: z.enum(["auto", "manual"]),
    margin_pct: z.string().trim(),
    manual_rate: z.string().trim(),
    min_rate: z.string().trim(),
    max_rate: z.string().trim(),
  })
  .superRefine((value, context) => {
    if (value.mode === "auto") {
      // -20 to 20 since REQ13 29: a negative margin sells under the market.
      if (value.margin_pct !== "" && !(signedDecimal.test(value.margin_pct) && Math.abs(Number(value.margin_pct)) <= 20)) {
        context.addIssue({ code: "custom", path: ["margin_pct"], message: "margin" });
      }
      for (const field of ["min_rate", "max_rate"] as const) {
        if (value[field] !== "" && !rateOk(value[field])) context.addIssue({ code: "custom", path: [field], message: "rate" });
      }
      if (rateOk(value.min_rate) && rateOk(value.max_rate) && Number(value.min_rate) > Number(value.max_rate)) {
        context.addIssue({ code: "custom", path: ["max_rate"], message: "bounds" });
      }
    }
    if (value.mode === "manual" && !rateOk(value.manual_rate)) {
      context.addIssue({ code: "custom", path: ["manual_rate"], message: value.manual_rate === "" ? "required" : "rate" });
    }
  });
export type ExchangeForm = z.infer<typeof exchangeFormSchema>;

export function exchangeToForm(settings: ExchangeRateSettings): ExchangeForm {
  return {
    mode: settings.mode,
    margin_pct: settings.margin_pct ?? "",
    manual_rate: settings.manual_rate ?? "",
    min_rate: settings.min_rate ?? "",
    max_rate: settings.max_rate ?? "",
  };
}

/** Only what the mode uses is sent: auto with its margin and bounds (empty clears a bound), manual with its rate. */
export function exchangeFormToInput(form: ExchangeForm): ExchangeRateSettings {
  return form.mode === "auto"
    ? {
        mode: "auto",
        margin_pct: form.margin_pct === "" ? "0" : form.margin_pct,
        min_rate: form.min_rate === "" ? null : form.min_rate,
        max_rate: form.max_rate === "" ? null : form.max_rate,
      }
    : { mode: "manual", manual_rate: form.manual_rate };
}

/* ───────────── The payment tab: methods and Sham Cash together ───────────── */

export const paymentFormSchema = z
  .object({ cod: z.boolean(), shamcash: z.boolean(), account: shamcashFormSchema })
  .superRefine((value, context) => {
    if (!value.cod && !value.shamcash) context.addIssue({ code: "custom", path: ["cod"], message: "oneMethod" });
    if (value.shamcash) {
      if (value.account.account_number.trim() === "") context.addIssue({ code: "custom", path: ["account", "account_number"], message: "required" });
      if (value.account.account_name.trim() === "") context.addIssue({ code: "custom", path: ["account", "account_name"], message: "required" });
    }
  });
export type PaymentForm = z.infer<typeof paymentFormSchema>;

export function paymentToForm(payments: PaymentSettings, shamcash: ShamcashSettings): PaymentForm {
  return { cod: payments.cod, shamcash: payments.shamcash, account: shamcashToForm(shamcash) };
}

/* ───────────── Tabs and their warnings ───────────── */

export const settingsTabs = ["store", "payment", "exchange"] as const;
export type SettingsTab = (typeof settingsTabs)[number];

export function parseSettingsTab(value: string | string[] | undefined): SettingsTab {
  const tab = Array.isArray(value) ? value[0] : value;
  return settingsTabs.find((name) => name === tab) ?? "store";
}

export const settingsHref = (tab: SettingsTab) => (tab === "store" ? "/admin/settings" : `/admin/settings?tab=${tab}`);

/** "TEST", "qa", "0000": values that look like test data left in (owner's design). */
export const looksLikeTestData = (value: string) => /test|\bqa\b|0000/i.test(value);

/** Sham Cash is on but its account is missing or looks like test data. */
export function shamcashNeedsLook(payments: PaymentSettings, shamcash: ShamcashSettings): boolean {
  if (!payments.shamcash) return false;
  const number = shamcash.account_number ?? "";
  const name = shamcash.account_name ?? "";
  return number.trim() === "" || name.trim() === "" || looksLikeTestData(number) || looksLikeTestData(name);
}

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * A manual rate next to the market (owner's design): how far it is from SP Today's last reading, and
 * whether it has not changed for a day. Only a warning text: nothing is saved or priced from it.
 */
export function manualRateCheck(exchange: ExchangeRateSettings, now: Date): { diff?: number; pct?: number; staleSince?: string } | null {
  if (exchange.mode !== "manual" || !exchange.rate) return null;
  const result: { diff?: number; pct?: number; staleSince?: string } = {};
  const market = exchange.sp_today?.rate ? Number(exchange.sp_today.rate) : NaN;
  const rate = Number(exchange.rate);
  if (Number.isFinite(market) && market > 0 && Number.isFinite(rate)) {
    const pct = ((rate - market) / market) * 100;
    if (Math.abs(pct) >= 1) {
      result.diff = rate - market;
      result.pct = pct;
    }
  }
  if (exchange.updated_at && now.getTime() - new Date(exchange.updated_at).getTime() > DAY_MS) result.staleSince = exchange.updated_at;
  return result.diff !== undefined || result.staleSince ? result : null;
}

/** The exchange tab wants a look: a reading not applied, a failed read, an automatic rate not read for a day, or a manual one off or old. */
export const exchangeNeedsLook = (exchange: ExchangeRateSettings, now: Date) =>
  Boolean(exchange.rejected) || Boolean(exchange.sp_today?.failed_at) || Boolean(exchange.is_stale) || manualRateCheck(exchange, now) !== null;

/** 409 EXCHANGE_RATE_REJECTED's details on "read now" (REQ13 30). */
export type RejectedReading = { rate: string; previous_rate: string; reason: "jump" | "out_of_bounds"; can_confirm: boolean };

export function rejectedReading(details: unknown): RejectedReading | null {
  if (typeof details !== "object" || details === null) return null;
  const value = details as Record<string, unknown>;
  if (typeof value.rate !== "string" || typeof value.previous_rate !== "string" || typeof value.can_confirm !== "boolean") return null;
  return { rate: value.rate, previous_rate: value.previous_rate, reason: value.reason === "out_of_bounds" ? "out_of_bounds" : "jump", can_confirm: value.can_confirm };
}
