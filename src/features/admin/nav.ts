import type { LucideIcon } from "lucide-react";
import { FileText, FolderTree, History, Images, LayoutDashboard, MapPinned, Package, ReceiptText, Settings, Store, SwatchBook, Tags, TicketPercent, UserCog, UsersRound } from "lucide-react";
import type { Ability } from "./auth/session";
import type messages from "@/messages/admin/ar.json";

/**
 * Admin sections (TD §8.1 admin routes, SRS §6.1 permissions).
 * A section without its ability is not shown at all (SRS §6): never a disabled item.
 * The server still refuses the real request; hiding is only for the eye.
 * Add a section here when its screens are built.
 */
export type NavItem = {
  key: keyof (typeof messages)["Nav"];
  href: string;
  icon: LucideIcon;
  /** Required ability. Undefined: every admin (owner and staff) sees it. */
  ability?: Ability;
};

export const navItems: NavItem[] = [
  { key: "dashboard", href: "/admin", icon: LayoutDashboard },
  { key: "orders", href: "/admin/orders", icon: ReceiptText, ability: "orders.manage" },
  { key: "products", href: "/admin/products", icon: Package, ability: "products.manage" },
  { key: "customers", href: "/admin/customers", icon: UsersRound, ability: "customers.view" },
  { key: "traders", href: "/admin/traders", icon: Store, ability: "traders.manage" },
  { key: "categories", href: "/admin/categories", icon: FolderTree, ability: "catalog.manage" },
  { key: "brands", href: "/admin/brands", icon: Tags, ability: "catalog.manage" },
  { key: "optionTypes", href: "/admin/option-types", icon: SwatchBook, ability: "catalog.manage" },
  { key: "coupons", href: "/admin/coupons", icon: TicketPercent, ability: "coupons.manage" },
  { key: "content", href: "/admin/content/banners", icon: Images, ability: "content.manage" },
  { key: "pages", href: "/admin/content/pages", icon: FileText, ability: "content.manage" },
  { key: "locations", href: "/admin/locations", icon: MapPinned, ability: "locations.manage" },
  { key: "staff", href: "/admin/staff", icon: UserCog, ability: "staff.manage" },
  { key: "audit", href: "/admin/audit", icon: History, ability: "audit.view" },
  { key: "settings", href: "/admin/settings", icon: Settings, ability: "settings.manage" },
];

export function visibleNav(abilities: readonly Ability[]): NavItem[] {
  return navItems.filter((item) => !item.ability || abilities.includes(item.ability));
}
