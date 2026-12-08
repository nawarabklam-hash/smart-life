"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { LogOut } from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/admin/ui/sidebar";
import { adminLogout } from "../auth/actions";
import type { AdminUser } from "../auth/session";
import { visibleNav } from "../nav";
import { Wordmark } from "./Wordmark";

export function AdminSidebar({ user }: { user: AdminUser }) {
  const t = useTranslations();
  const pathname = usePathname();
  const { setOpenMobile } = useSidebar();
  const items = visibleNav(user.abilities);

  return (
    // The admin is RTL: the sidebar sits on the start side, which is the right.
    <Sidebar side="right" collapsible="offcanvas">
      <SidebarHeader>
        <Wordmark className="px-2 py-2 text-xl" />
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {items.map((item) => {
                const active = item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
                return (
                  <SidebarMenuItem key={item.key}>
                    <SidebarMenuButton
                      isActive={active}
                      render={<Link href={item.href} onClick={() => setOpenMobile(false)} />}
                    >
                      <item.icon />
                      <span>{t(`Nav.${item.key}`)}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <div className="px-2 text-sm">
          <div className="font-medium">{user.name}</div>
          <div className="text-muted-foreground">{t(user.type === "owner" ? "Shell.owner" : "Shell.staff")}</div>
        </div>
        <form action={adminLogout}>
          <SidebarMenuButton type="submit">
            <LogOut />
            <span>{t("Shell.logout")}</span>
          </SidebarMenuButton>
        </form>
      </SidebarFooter>
    </Sidebar>
  );
}
