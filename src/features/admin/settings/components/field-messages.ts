"use client";

import { useTranslations } from "next-intl";
import { ApiError } from "@/lib/api/errors";

/**
 * A failed save: each 422 message goes under its field through `place` (which returns false for a
 * field the form does not have), and what is left is returned as the save bar's error text.
 */
export function failureText(failure: unknown, fallback: string, place: (field: string, message: string) => boolean): string | undefined {
  const apiError = failure instanceof ApiError ? failure : new ApiError(0, null);
  const fields = Object.entries(apiError.fieldErrors);
  const placed = fields.filter(([field, messages]) => messages[0] !== undefined && place(field, messages[0]));
  if (fields.length > 0 && placed.length === fields.length) return undefined;
  return apiError.message || fallback;
}

/** zod messages are keys under Settings.error; server messages are already translated. */
export function useFieldMessage() {
  const t = useTranslations("Settings.error");
  return (error: { type?: string; message?: string } | undefined) => {
    if (!error?.message) return undefined;
    return [{ message: error.type === "server" ? error.message : t(error.message as Parameters<typeof t>[0]) }];
  };
}
