"use client";

import { useState, type ReactNode } from "react";
import { DirectionProvider } from "@base-ui/react/direction-provider";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ToastProvider } from "@/components/ui/Toast";
import { retryOnce } from "@/lib/query-retry";

/** Client providers for the store: client data (TanStack Query, TD 05), the text direction for Base UI popups, and short messages (toasts). */
export function Providers({ direction, children }: { direction: "rtl" | "ltr"; children: ReactNode }) {
  // One QueryClient per browser tab, created once (never shared between users on the server).
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: { queries: { retry: retryOnce, refetchOnWindowFocus: false } },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <DirectionProvider direction={direction}>
        <ToastProvider>{children}</ToastProvider>
      </DirectionProvider>
    </QueryClientProvider>
  );
}
