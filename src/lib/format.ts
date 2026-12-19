import type { Money } from "@/lib/api/types";

/**
 * Display formatting (CLAUDE.md, Store rules). Latin digits in both languages.
 * Prices arrive from the server as final, rounded USD strings ("1000.00"): this only formats them,
 * it never rounds or computes. Show the result inside a `dir="ltr"` element.
 * Cents only when there are some (owner's decision): "1150.00" -> "$1,150", "19.99" -> "$19.99".
 */
const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const usdWhole = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 0, maximumFractionDigits: 0 });
const integer = new Intl.NumberFormat("en-US");

export function formatPrice(value: Money): string {
  // Read from the string, so a whole amount is never decided by float arithmetic.
  const hasCents = /\.\d*[1-9]/.test(value);
  return (hasCents ? usd : usdWhole).format(Number(value));
}

/**
 * New Syrian pounds from the API's `*_syp` fields: whole numbers as strings, already rounded up to
 * the nearest 10 by the server (FX1). Only thousands separators are added ("15530" -> "15,530"):
 * BigInt keeps every digit, so nothing is rounded here. `null` (no exchange rate yet, or an order
 * placed before the rate existed) stays `null`: the caller then shows the dollar amount alone.
 * The unit ("ل.س") comes from the messages, around this number.
 */
export function formatSyp(value: string | null | undefined): string | null {
  if (value == null || !/^-?\d+$/.test(value)) return null;
  return integer.format(BigInt(value));
}

/** An exchange rate as sent ("155.00", "155.25"): shown without trailing zeros ("155", "155.25"). */
const rate = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });
export function formatRate(value: string): string {
  return rate.format(Number(value));
}

export function formatCount(value: number): string {
  return integer.format(value);
}

const relativeUnits: ReadonlyArray<[Intl.RelativeTimeFormatUnit, number]> = [
  ["year", 365 * 24 * 3600],
  ["month", 30 * 24 * 3600],
  ["week", 7 * 24 * 3600],
  ["day", 24 * 3600],
  ["hour", 3600],
  ["minute", 60],
];

/** "قبل 5 دقائق" / "5 minutes ago", "الآن" under a minute. `-u-nu-latn` keeps the digits Latin. */
export function formatRelativeTime(date: string, now: Date, locale: "ar" | "en"): string {
  const format = new Intl.RelativeTimeFormat(`${locale}-u-nu-latn`, { numeric: "auto" });
  const seconds = (new Date(date).getTime() - now.getTime()) / 1000;
  for (const [unit, size] of relativeUnits) {
    if (Math.abs(seconds) >= size) return format.format(Math.round(seconds / size), unit);
  }
  return format.format(0, "second");
}

const dateTime = new Intl.DateTimeFormat("ar-SY-u-nu-latn", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  timeZone: "Asia/Damascus",
});

/**
 * "10 كانون الأول 2026، 4:11 م": Levantine month names, Latin digits, always in Damascus time
 * (the store's days are Damascus days, SRS §6.2), so the server and the browser print the same text.
 */
export function formatDateTime(date: string): string {
  return dateTime.format(new Date(date));
}

const dateOnly = new Intl.DateTimeFormat("ar-SY-u-nu-latn", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Damascus",
});

/** "10 كانون الأول 2026": the Damascus day only, same style as formatDateTime. */
export function formatDate(date: string): string {
  return dateOnly.format(new Date(date));
}

const timeOnly = new Intl.DateTimeFormat("ar-SY-u-nu-latn", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Damascus" });

/** "8:16 م": the Damascus time of day only, for rows already grouped by day. */
export function formatTime(date: string): string {
  return timeOnly.format(new Date(date));
}

const dayMonth = new Intl.DateTimeFormat("ar-SY-u-nu-latn", { day: "numeric", month: "long", timeZone: "Asia/Damascus" });

/** "10 كانون الأول": a Damascus day without the year, for day headings in a recent list. */
export function formatDayMonth(date: string): string {
  return dayMonth.format(new Date(date));
}

const dayKey = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Damascus", year: "numeric", month: "2-digit", day: "2-digit" });

/** The Damascus day (`Y-m-d`) of an instant, to group rows by day and to compare with today. */
export function damascusDayOf(date: string | Date): string {
  return dayKey.format(typeof date === "string" ? new Date(date) : date);
}

/** A `Y-m-d` day moved by whole days (calendar arithmetic in UTC, so no time zone shifts it). */
export function shiftDay(day: string, days: number): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/**
 * Two Damascus days as one range, the shared parts written once: "1 – 12 كانون الأول 2026".
 * For Y-m-d strings from the API (a day, not an instant).
 */
export function formatDateRange(from: string, to: string): string {
  return dateOnly.formatRange(new Date(from), new Date(to));
}

/** A percentage as sent ("10.00", "12.50") without trailing zeros: "10%", "12.5%". Show it in dir="ltr". */
export function formatPct(value: string): string {
  return `${value.includes(".") ? value.replace(/\.?0+$/, "") : value}%`;
}

/** A coupon's discount as sent (REQ13 7): "10%" for a percentage, the dollar amount for a fixed one. Show it in dir="ltr". */
export function formatCouponDiscount(coupon: { type?: "pct" | "fixed" | null; pct?: string | null; amount?: string | null }): string {
  if (coupon.type === "fixed" && coupon.amount) return formatPrice(coupon.amount);
  return coupon.pct ? formatPct(coupon.pct) : "";
}

/** Today and the first of the month as Damascus days (`Y-m-d`), the days the API's date filters use. */
export function damascusDays(): { day: string; monthStart: string } {
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Damascus", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  return { day, monthStart: `${day.slice(0, 8)}01` };
}

/*
 * Store dates, in the customer's language (the formatters above are the admin's, Arabic only).
 * Damascus time and Latin digits in both languages (CLAUDE.md, Store rules).
 */
const storeDateTime = {
  ar: new Intl.DateTimeFormat("ar-SY-u-nu-latn", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Damascus" }),
  en: new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Damascus" }),
};
const storeDate = {
  ar: new Intl.DateTimeFormat("ar-SY-u-nu-latn", { dateStyle: "long", timeZone: "Asia/Damascus" }),
  en: new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "Asia/Damascus" }),
};

/** "17 كانون الأول 2026، 10:30 ص" / "17 Dec 2026, 10:30". */
export function formatStoreDateTime(date: string, locale: "ar" | "en"): string {
  return storeDateTime[locale].format(new Date(date));
}

/** "17 كانون الأول 2026" / "17 December 2026". */
export function formatStoreDate(date: string, locale: "ar" | "en"): string {
  return storeDate[locale].format(new Date(date));
}
