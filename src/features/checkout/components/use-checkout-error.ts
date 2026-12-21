"use client";

import { useTranslations } from "next-intl";
import type { FieldError } from "react-hook-form";

/**
 * A checkout field's message: our own checks give a key under "Checkout.errors" (schemas.ts), the
 * server's VALIDATION_FAILED gives a translated message, shown as is (CLAUDE.md, Errors).
 */
export function useCheckoutError() {
  const t = useTranslations("Checkout.errors");
  return (error: FieldError | undefined): string | undefined => {
    if (!error?.message) return undefined;
    return error.type === "server" ? error.message : t(error.message as Parameters<typeof t>[0]);
  };
}
