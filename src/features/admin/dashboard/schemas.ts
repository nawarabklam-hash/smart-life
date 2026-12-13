import { z } from "zod";

/**
 * Dashboard period from the URL (`?period=today|week|month|custom&from=&to=`), SRS §6.2.
 * Anything unknown falls back to the default month. Range rules (from <= to, at most 366 days)
 * are the server's: a bad custom range comes back as VALIDATION_FAILED with its message.
 */
export const periods = ["today", "week", "month", "custom"] as const;
export type Period = (typeof periods)[number];

const date = z.iso.date();

export type PeriodQuery = { period: Exclude<Period, "custom"> } | { period: "custom"; from: string; to: string };

export function parsePeriod(searchParams: Record<string, string | string[] | undefined>): PeriodQuery {
  const first = (key: string) => {
    const value = searchParams[key];
    return Array.isArray(value) ? value[0] : value;
  };
  const period = z.enum(periods).catch("month").parse(first("period"));

  if (period !== "custom") return { period };
  const from = date.safeParse(first("from"));
  const to = date.safeParse(first("to"));
  return from.success && to.success ? { period, from: from.data, to: to.data } : { period: "month" };
}
