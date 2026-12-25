"use client";

import { useState, type ReactNode } from "react";
import { DirectionProvider } from "@base-ui/react/direction-provider";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { TooltipProvider } from "@/components/admin/ui/tooltip";
import { retryOnce } from "@/lib/query-retry";

/**
 * Client providers for every admin page: RTL for Base UI popups, tooltips, client data. The texts come
 * separately: all of them in the panel (PanelTexts), only their own on the sign-in pages (AuthTexts).
 */
export function AdminProviders({ children }: { children: ReactNode }) {
  // One QueryClient per browser tab, created once (never shared between users on the server).
  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { retry: retryOnce, refetchOnWindowFocus: false } } }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <DirectionProvider direction="rtl">
        <TooltipProvider>{children}</TooltipProvider>
      </DirectionProvider>
    </QueryClientProvider>
  );
}
