import type { LucideIcon } from "lucide-react";
import { FileText, FolderTree, History, Images, LayoutDashboard, MapPinned, Package, ReceiptText, Settings, Store, SwatchBook, Tags, TicketPercent, UserCog, UsersRound } from "lucide-react";
import type { Tone } from "@/components/admin/tones";
import type { Ability } from "./auth/session";
import type messages from "@/messages/admin/ar.json";

/**
 * Admin sections (TD §8.1 admin routes, SRS §6.1 permissions).
 * A section without its ability is not shown at all (SRS §6): never a disabled item.
 * The server still refuses the real request; hiding is only for the eye.
 * Add a section here when its screens are built.
 */
export type NavGroup = "main" | "catalog" | "marketing" | "store" | "admin";

/** What a sidebar badge counts (from the dashboard's pending counts). */
export type NavCount = "orders" | "products" | "traders";

export type NavItem = {
  key: keyof (typeof messages)["Nav"];
  href: string;
  icon: LucideIcon;
  /** Required ability. Undefined: every admin (owner and staff) sees it. */
  ability?: Ability;
  /** The sidebar group it sits in (owner's design). */
  group: NavGroup;
  /** The section's colour: page icon, stat card lines, empty states. */
  tone: Tone;
  /** A count badge next to it, when the dashboard has one. */
  count?: NavCount;
};

/** Group order in the sidebar. "main" has no title. */
export const navGroups: NavGroup[] = ["main", "catalog", "marketing", "store", "admin"];

export const navItems: NavItem[] = [
  { key: "dashboard", href: "/admin", icon: LayoutDashboard, group: "main", tone: "blue" },
  { key: "orders", href: "/admin/orders", icon: ReceiptText, ability: "orders.manage", group: "main", tone: "blue", count: "orders" },
  { key: "customers", href: "/admin/customers", icon: UsersRound, ability: "customers.view", group: "main", tone: "green" },
  { key: "traders", href: "/admin/traders", icon: Store, ability: "traders.manage", group: "main", tone: "green", count: "traders" },
  { key: "products", href: "/admin/products", icon: Package, ability: "products.manage", group: "catalog", tone: "violet", count: "products" },
  { key: "categories", href: "/admin/categories", icon: FolderTree, ability: "catalog.manage", group: "catalog", tone: "violet" },
  { key: "brands", href: "/admin/brands", icon: Tags, ability: "catalog.manage", group: "catalog", tone: "violet" },
  { key: "optionTypes", href: "/admin/option-types", icon: SwatchBook, ability: "catalog.manage", group: "catalog", tone: "violet" },
  { key: "coupons", href: "/admin/coupons", icon: TicketPercent, ability: "coupons.manage", group: "marketing", tone: "amber" },
  { key: "content", href: "/admin/content/banners", icon: Images, ability: "content.manage", group: "marketing", tone: "amber" },
  { key: "pages", href: "/admin/content/pages", icon: FileText, ability: "content.manage", group: "store", tone: "navy" },
  { key: "locations", href: "/admin/locations", icon: MapPinned, ability: "locations.manage", group: "store", tone: "navy" },
  { key: "staff", href: "/admin/staff", icon: UserCog, ability: "staff.manage", group: "admin", tone: "navy" },
  { key: "audit", href: "/admin/audit", icon: History, ability: "audit.view", group: "admin", tone: "navy" },
  { key: "settings", href: "/admin/settings", icon: Settings, ability: "settings.manage", group: "admin", tone: "navy" },
];

export function visibleNav(abilities: readonly Ability[]): NavItem[] {
  return navItems.filter((item) => !item.ability || abilities.includes(item.ability));
}

/** The section a path belongs to (the longest matching href), for its tone and icon. */
export function navItemFor(pathname: string): NavItem | undefined {
  return [...navItems]
    .sort((a, b) => b.href.length - a.href.length)
    .find((item) => (item.href === "/admin" ? pathname === "/admin" : pathname === item.href || pathname.startsWith(`${item.href}/`)));
}
