import { Suspense, type ReactNode } from "react";
import { PanelTexts } from "@/features/admin/shell/PanelTexts";
import "@/styles/admin-print.css";

/**
 * Printable admin pages: no sidebar, no bell, just the sheet. Each page checks the admin session
 * and ability on the server itself (requireAbility) before it renders anything; that check reads a
 * cookie, so it sits inside <Suspense> (Cache Components).
 */
export default function PrintLayout({ children }: { children: ReactNode }) {
  return (
    <PanelTexts>
      <Suspense fallback={null}>{children}</Suspense>
    </PanelTexts>
  );
}
