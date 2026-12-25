"use client";

import type { ReactNode } from "react";
import { NextIntlClientProvider } from "next-intl";
import { ToastProvider } from "@/components/admin/Toast";
import { adminLocale, adminMessages } from "../i18n";

/** All the admin's Arabic texts for client components, and the toasts (which need them): panel and print pages. */
export function PanelTexts({ children }: { children: ReactNode }) {
  return (
    <NextIntlClientProvider locale={adminLocale} messages={adminMessages} timeZone="Asia/Damascus">
      <ToastProvider>{children}</ToastProvider>
    </NextIntlClientProvider>
  );
}
