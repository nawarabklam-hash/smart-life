"use client";

import { useState, type ReactNode } from "react";
import { DirectionProvider } from "@base-ui/react/direction-provider";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

/** Client providers for the store: client data (TanStack Query, TD 05) and the text direction for Base UI popups. */
export function Providers({ direction, children }: { direction: "rtl" | "ltr"; children: ReactNode }) {
  // One QueryClient per browser tab, created once (never shared between users on the server).
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <DirectionProvider direction={direction}>{children}</DirectionProvider>
    </QueryClientProvider>
  );
}
