"use client";

import type { ReactNode } from "react";
import { DirectionProvider } from "@base-ui/react/direction-provider";
import { NextIntlClientProvider } from "next-intl";
import { TooltipProvider } from "@/components/admin/ui/tooltip";
import { adminLocale, adminMessages } from "../i18n";

/** Client providers for the admin: Arabic texts, RTL for Base UI popups, tooltips. */
export function AdminProviders({ children }: { children: ReactNode }) {
  return (
    <NextIntlClientProvider locale={adminLocale} messages={adminMessages} timeZone="Asia/Damascus">
      <DirectionProvider direction="rtl">
        <TooltipProvider>{children}</TooltipProvider>
      </DirectionProvider>
    </NextIntlClientProvider>
  );
}
