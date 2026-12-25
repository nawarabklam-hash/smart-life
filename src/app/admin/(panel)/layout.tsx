import { Suspense, type ReactNode } from "react";
import { NavigationTracker } from "@/components/admin/BackLink";
import { Skeleton } from "@/components/admin/ui/skeleton";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/admin/ui/sidebar";
import { requireAdmin } from "@/features/admin/auth/session";
import { NotificationBell } from "@/features/admin/notifications/components/NotificationBell";
import { SoundToggle } from "@/features/admin/notifications/components/SoundToggle";
import { adminT } from "@/features/admin/i18n";
import { GlobalSearch } from "@/features/admin/shell/GlobalSearch";
import { AdminSidebar } from "@/features/admin/shell/AdminSidebar";
import { PanelTexts } from "@/features/admin/shell/PanelTexts";
import { SectionScope } from "@/features/admin/shell/SectionScope";

/**
 * Every page under (panel) is protected here, on the server (CLAUDE.md, Admin panel):
 * no valid admin session, no page. The check reads a cookie, so it is per request and sits
 * inside <Suspense> (Cache Components).
 */
export default function PanelLayout({ children }: { children: ReactNode }) {
  return (
    <PanelTexts>
      <Suspense fallback={<PanelLoading />}>
        <ProtectedPanel>{children}</ProtectedPanel>
      </Suspense>
    </PanelTexts>
  );
}

async function ProtectedPanel({ children }: { children: ReactNode }) {
  const user = await requireAdmin();

  return (
    <SidebarProvider>
      {/* Remembers the pages visited, for the smart back links. Reads the URL, so it sits in <Suspense>. */}
      <Suspense fallback={null}>
        <NavigationTracker />
      </Suspense>
      <AdminSidebar user={user} />
      {/* min-w-0: the content column never grows past the window; a wide table scrolls inside itself. */}
      {/* Redesigned pages mark their root with data-page="themed": the content area turns the light page tone. */}
      <SidebarInset className="min-w-0 has-data-[page=themed]:bg-page">
        <header className="box-content flex h-16 items-center gap-2 border-b border-line bg-card px-4">
          {/* aria-label overrides the generated English "Toggle Sidebar" text for screen readers. */}
          <SidebarTrigger aria-label={adminT("Shell")("menu")} />
          {/* The panel search, on every page (owner's request). */}
          <div className="min-w-0 flex-1 md:max-w-xl">
            <GlobalSearch abilities={user.abilities} />
          </div>
          <div className="ms-auto flex shrink-0 items-center gap-2">
            <SoundToggle />
            <NotificationBell />
          </div>
        </header>
        {/* The open section's colour for the page (reads the URL; a client component, no data). */}
        <SectionScope className="p-4 md:p-6">{children}</SectionScope>
      </SidebarInset>
    </SidebarProvider>
  );
}

function PanelLoading() {
  return (
    <div className="space-y-4 p-6">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-32 w-full" />
    </div>
  );
}
