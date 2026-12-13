"use client";

import { useState, type ReactNode } from "react";
import { DirectionProvider } from "@base-ui/react/direction-provider";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { NextIntlClientProvider } from "next-intl";
import { ToastProvider } from "@/components/admin/Toast";
import { TooltipProvider } from "@/components/admin/ui/tooltip";
import { adminLocale, adminMessages } from "../i18n";

/** Client providers for the admin: Arabic texts, RTL for Base UI popups, tooltips, toasts, client data. */
export function AdminProviders({ children }: { children: ReactNode }) {
  // One QueryClient per browser tab, created once (never shared between users on the server).
  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } } }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <NextIntlClientProvider locale={adminLocale} messages={adminMessages} timeZone="Asia/Damascus">
        <DirectionProvider direction="rtl">
          <TooltipProvider>
            <ToastProvider>{children}</ToastProvider>
          </TooltipProvider>
        </DirectionProvider>
      </NextIntlClientProvider>
    </QueryClientProvider>
  );
}
