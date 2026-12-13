"use client";

import { useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { useQuery } from "@tanstack/react-query";
import { KeyRound, LogOut } from "lucide-react";
import { InitialAvatar } from "@/components/admin/InitialAvatar";
import { Logo } from "@/components/ui/Logo";
import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader, useSidebar } from "@/components/admin/ui/sidebar";
import { clientGet } from "@/lib/api/client";
import type { ItemResponse } from "@/lib/api/types";
import type { components } from "@/lib/api/schema";
import { cn } from "@/lib/utils";
import { adminLogout } from "../auth/actions";
import type { AdminUser } from "../auth/session";
import { navGroups, visibleNav, type NavCount, type NavItem } from "../nav";

type Pending = components["schemas"]["Dashboard"]["pending"];

/**
 * The admin sidebar (owner's design): navy, the logo on a white tile, items in titled groups, count
 * badges, and the user at the bottom. The open section's blue background slides to the item you go
 * to. Sections without the ability are not shown at all (SRS §6.1).
 */
export function AdminSidebar({ user }: { user: AdminUser }) {
  const t = useTranslations();
  const pathname = usePathname();
  const { setOpenMobile, openMobile } = useSidebar();
  const items = visibleNav(user.abilities);
  const counts = useNavCounts(user.abilities.includes("orders.manage"));

  const isActive = (item: NavItem) =>
    item.href === "/admin" ? pathname === "/admin" : pathname === item.href || pathname.startsWith(`${item.href}/`);
  // The longest matching href wins ("/admin/content/pages" over "/admin/content/banners").
  const active = items.filter(isActive).sort((a, b) => b.href.length - a.href.length)[0];

  // The sliding background: measured under the active item once the page has its layout.
  const nav = useRef<HTMLDivElement>(null);
  const [marker, setMarker] = useState<{ top: number; height: number } | undefined>();
  // Measured again when the phone menu opens: while it is closed everything measures 0.
  useLayoutEffect(() => {
    const element = nav.current?.querySelector<HTMLElement>("[data-current]");
    setMarker(element && element.offsetHeight > 0 ? { top: element.offsetTop, height: element.offsetHeight } : undefined);
  }, [active?.key, items.length, openMobile]);

  return (
    // The admin is RTL: the sidebar sits on the start side, which is the right.
    <Sidebar side="right" collapsible="offcanvas">
      <SidebarHeader className="px-4 pt-5 pb-4">
        <div className="flex items-center justify-center rounded-xl bg-white px-3 py-3">
          <Logo className="h-14" />
        </div>
      </SidebarHeader>

      <SidebarContent className="px-3 pb-3">
        <div ref={nav} className="relative" data-ready={marker ? "" : undefined}>
          {marker ? (
            <span
              aria-hidden
              className="absolute inset-x-0 rounded-lg bg-primary transition-[top,height] duration-200 ease-out motion-reduce:transition-none"
              // Measured layout, not a colour: the only way to slide the background to the open item.
              style={{ top: marker.top, height: marker.height }}
            />
          ) : null}
          {navGroups.map((group) => {
            const groupItems = items.filter((item) => item.group === group);
            if (groupItems.length === 0) return null;
            return (
              <div key={group} className="mb-3 last:mb-0">
                {group === "main" ? null : (
                  <p className="px-3 pt-3 pb-2 text-[0.8125rem] font-semibold text-nav-label">{t(`NavGroup.${group}`)}</p>
                )}
                <ul className="grid gap-0.5">
                  {groupItems.map((item) => {
                    const current = item.key === active?.key;
                    const count = item.count ? counts?.[item.count] : undefined;
                    return (
                      <li key={item.key}>
                        <Link
                          href={item.href}
                          onClick={() => setOpenMobile(false)}
                          aria-current={current ? "page" : undefined}
                          data-current={current ? "" : undefined}
                          className={cn(
                            "relative flex h-11 items-center gap-3 rounded-lg px-3 text-[0.9375rem] font-medium transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:outline-none",
                            current
                              ? // Before the marker is measured (first paint), the item draws its own blue.
                                "font-semibold text-white [[data-ready]_&]:bg-transparent bg-primary"
                              : "text-nav-text hover:bg-navy-2 hover:text-white",
                          )}
                        >
                          <item.icon className="size-5 shrink-0" aria-hidden />
                          <span className="min-w-0 flex-1 truncate">{t(`Nav.${item.key}`)}</span>
                          {count ? <CountBadge count={count} current={current} /> : null}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </div>
      </SidebarContent>

      <SidebarFooter className="border-t border-navy-line p-3">
        <div className="flex items-center gap-3 px-1 py-1">
          <InitialAvatar name={user.name} className="size-10" />
          <div className="min-w-0 text-sm">
            <p className="truncate text-[0.9375rem] font-semibold text-white">{user.name}</p>
            <p className="text-[0.8125rem] text-nav-label">{t(user.type === "owner" ? "Shell.owner" : "Shell.staff")}</p>
          </div>
        </div>
        <Link
          href="/admin/password"
          onClick={() => setOpenMobile(false)}
          aria-current={pathname === "/admin/password" ? "page" : undefined}
          className={cn(
            "flex h-10 items-center gap-3 rounded-lg px-3 text-[0.9375rem] transition-colors duration-200 hover:bg-navy-2 hover:text-white",
            pathname === "/admin/password" ? "bg-navy-2 text-white" : "text-nav-text",
          )}
        >
          <KeyRound className="size-4.5 shrink-0" aria-hidden />
          {t("Shell.password")}
        </Link>
        <form action={adminLogout}>
          <button
            type="submit"
            className="flex h-10 w-full items-center gap-3 rounded-lg px-3 text-[0.9375rem] text-nav-text transition-colors duration-200 hover:bg-navy-2 hover:text-white"
          >
            <LogOut className="size-4.5 shrink-0" aria-hidden />
            {t("Shell.logout")}
          </button>
        </form>
      </SidebarFooter>
    </Sidebar>
  );
}

/** A count next to a section; it bumps once when the number goes up. */
function CountBadge({ count, current }: { count: number; current: boolean }) {
  const [seen, setSeen] = useState(count);
  const [bump, setBump] = useState(0);
  if (count !== seen) {
    if (count > seen) setBump((n) => n + 1);
    setSeen(count);
  }
  return (
    <span
      key={bump}
      className={cn(
        "min-w-6 rounded-full px-1.5 text-center text-[0.8125rem]/6 font-bold tabular-nums",
        bump > 0 && "animate-bump",
        current ? "bg-white text-primary" : "bg-amber text-navy",
      )}
    >
      {count}
    </span>
  );
}

/**
 * The sidebar's counts, from the dashboard's "needs action" figures (GET /admin/dashboard, which
 * needs orders.manage): orders waiting for the team, products awaiting a price, traders awaiting
 * approval. Read again every minute and when the tab comes back. Zero shows no badge.
 */
function useNavCounts(enabled: boolean): Partial<Record<NavCount, number>> | undefined {
  const query = useQuery({
    queryKey: ["admin", "nav-counts"],
    enabled,
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
    queryFn: async () => {
      const response = await clientGet<ItemResponse<{ pending: Pending }>>({ bff: "/api/admin", path: "/dashboard", query: { period: "today" } });
      return response.data.pending;
    },
  });
  const pending = query.data;
  if (!pending) return undefined;
  return {
    orders: (pending.receipts_to_review ?? 0) + (pending.cod_to_confirm ?? 0),
    products: pending.products_pending_pricing ?? 0,
    traders: pending.traders_pending ?? 0,
  };
}
