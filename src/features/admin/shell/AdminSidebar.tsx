"use client";

import { useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { useQuery } from "@tanstack/react-query";
import { ChevronUp, KeyRound, LogOut } from "lucide-react";
import { InitialAvatar } from "@/components/admin/InitialAvatar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/admin/ui/popover";
import { Logo } from "@/components/ui/Logo";
import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader, useSidebar } from "@/components/admin/ui/sidebar";
import { clientGet } from "@/lib/api/client";
import type { ItemResponse } from "@/lib/api/types";
import type { components } from "@/lib/api/schema";
import { openFresh } from "@/lib/open-fresh";
import { cn } from "@/lib/utils";
import { adminLogout } from "../auth/actions";
import type { AdminUser } from "../auth/session";
import { navGroups, visibleNav, type NavCount, type NavItem } from "../nav";

/** `product_requests` is TEMPORARY here: BACKEND_REQUESTS.md, item 5, until openapi.yaml has it. */
type Pending = components["schemas"]["Dashboard"]["pending"] & { product_requests?: number };

/**
 * The admin sidebar (owner's design): navy, the logo straight on the navy (mark and letters side by
 * side), items in titled groups, count badges, and the user's menu at the bottom. The open section's background (its colour at 18%) slides to the item you go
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
        <Link href="/admin" onClick={() => setOpenMobile(false)} className="flex items-center gap-3 rounded-lg px-2 py-1 focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:outline-none">
          <Logo variant="dark" withText={false} title="" className="h-10" />
          {/* The letters are a picture of the logo font, never typed text (CLAUDE.md "Design"). */}
          <Logo variant="dark" part="text" className="h-4" />
        </Link>
      </SidebarHeader>

      <SidebarContent className="px-3 pb-3">
        <div ref={nav} className="relative" data-ready={marker ? "" : undefined}>
          {marker ? (
            <span
              aria-hidden
              data-section={active?.section}
              // The open section's sidebar colour at 16% on the navy (owner's design).
              className="absolute inset-x-0 rounded-lg bg-sec-icon/16 transition-[top,height] duration-200 ease-out motion-reduce:transition-none"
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
                  <p className="px-3 pt-3 pb-2 text-xs font-semibold text-nav-label">{t(`NavGroup.${group}`)}</p>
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
                          data-section={item.section}
                          className={cn(
                            "relative flex h-11 items-center gap-3 rounded-lg px-3 text-[0.9375rem] font-medium transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:outline-none",
                            current
                              ? // Before the marker is measured (first paint), the item draws its own blue.
                                "font-semibold text-white [[data-ready]_&]:bg-transparent bg-sec-icon/16"
                              : "text-nav-text hover:bg-navy-2 hover:text-white",
                          )}
                        >
                          {/* Each icon in its section's light colour, made for the navy (owner's design). */}
                          <item.icon className="size-5 shrink-0 text-sec-icon" aria-hidden />
                          <span className="min-w-0 flex-1 truncate">{t(`Nav.${item.key}`)}</span>
                          {count ? <CountBadge count={count} /> : null}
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
        <UserMenu user={user} passwordOpen={pathname === "/admin/password"} onNavigate={() => setOpenMobile(false)} />
      </SidebarFooter>
    </Sidebar>
  );
}

/** A full load of the login page: this account's lists, notifications and searches do not stay in the tab. */
async function signOut() {
  await adminLogout();
  await openFresh("/admin/login");
}

/**
 * Who is signed in, at the bottom of the sidebar: name and role with an arrow. A tap opens a small
 * menu above it with "change password" and "log out" (owner's design: they are rarely used).
 */
function UserMenu({ user, passwordOpen, onNavigate }: { user: AdminUser; passwordOpen: boolean; onNavigate: () => void }) {
  const t = useTranslations("Shell");
  const [open, setOpen] = useState(false);
  const item =
    "flex h-10 w-full items-center gap-3 rounded-md px-3 text-start text-[0.9375rem] transition-colors duration-200 hover:bg-muted focus-visible:bg-muted focus-visible:outline-none";

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        aria-label={t("account", { name: user.name })}
        className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-start transition-colors duration-200 hover:bg-navy-2 focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:outline-none data-popup-open:bg-navy-2"
      >
        <InitialAvatar name={user.name} className="size-10" />
        <span className="min-w-0 flex-1 text-sm">
          <span className="block truncate text-[0.9375rem] font-semibold text-white">{user.name}</span>
          <span className="block text-[0.8125rem] text-nav-label">{t(user.type === "owner" ? "owner" : "staff")}</span>
        </span>
        <ChevronUp className={cn("size-4.5 shrink-0 text-nav-text transition-transform duration-200", open ? "" : "rotate-180")} aria-hidden />
      </PopoverTrigger>
      <PopoverContent side="top" align="start" className="w-(--anchor-width) gap-0 p-1.5">
        <Link
          href="/admin/password"
          aria-current={passwordOpen ? "page" : undefined}
          onClick={() => {
            setOpen(false);
            onNavigate();
          }}
          className={cn(item, passwordOpen && "bg-muted font-medium")}
        >
          <KeyRound className="size-4.5 shrink-0 text-sec-solid" aria-hidden />
          {t("password")}
        </Link>
        <form action={signOut}>
          <button type="submit" className={cn(item, "text-danger")}>
            <LogOut className="size-4.5 shrink-0" aria-hidden />
            {t("logout")}
          </button>
        </form>
      </PopoverContent>
    </Popover>
  );
}

/** A count next to a section, always amber (a meaning colour, owner's design); it bumps once when the number goes up. */
function CountBadge({ count }: { count: number }) {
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
        "bg-nav-badge text-nav-badge-foreground",
        bump > 0 && "animate-bump",
      )}
    >
      {count}
    </span>
  );
}

/**
 * The sidebar's counts, from the dashboard's "needs action" figures (GET /admin/dashboard, which
 * needs orders.manage): orders waiting for the team, products awaiting a price, traders awaiting
 * approval, products customers asked for. Read again every minute and when the tab comes back. Zero shows no badge.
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
    productRequests: pending.product_requests ?? 0,
  };
}
