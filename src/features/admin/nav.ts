import type { LucideIcon } from "lucide-react";
import { FileText, FolderTree, History, Images, LayoutDashboard, MapPin, Megaphone, MessageSquareQuote, Package, PackageSearch, ReceiptText, Settings, Store, SwatchBook, Tags, TicketPercent, UserCog, UsersRound } from "lucide-react";
import type { Ability } from "./auth/session";
import type messages from "@/messages/admin/ar.json";

/**
 * Admin sections (TD §8.1 admin routes, SRS §6.1 permissions).
 * A section without its ability is not shown at all (SRS §6): never a disabled item.
 * The server still refuses the real request; hiding is only for the eye.
 * Add a section here when its screens are built.
 */
export type NavGroup = "main" | "sales" | "catalog" | "marketing" | "store" | "admin";

/**
 * The colour family of a page (owner's system, 2026-12-14): each sidebar section belongs to one, and
 * every page under it takes its colour (admin.css, data-section). Pages outside every section: home.
 * Palette 2026-12-16: home sky, sales teal, catalog violet, marketing orange, store + admin indigo.
 */
export type Section = "home" | "sales" | "catalog" | "marketing" | "system";

/** What a sidebar badge counts (from the dashboard's pending counts). */
export type NavCount = "orders" | "products" | "traders" | "productRequests";

export type NavItem = {
  key: keyof (typeof messages)["Nav"];
  href: string;
  icon: LucideIcon;
  /** Required ability. Undefined: every admin (owner and staff) sees it. */
  ability?: Ability;
  /** The sidebar group it sits in (owner's design). */
  group: NavGroup;
  /** The colour family of the section's pages. */
  section: Section;
  /** A count badge next to it, when the dashboard has one. */
  count?: NavCount;
};

/** Group order in the sidebar. "main" has no title. */
export const navGroups: NavGroup[] = ["main", "sales", "catalog", "marketing", "store", "admin"];

export const navItems: NavItem[] = [
  { key: "dashboard", href: "/admin", icon: LayoutDashboard, group: "main", section: "home" },
  { key: "orders", href: "/admin/orders", icon: ReceiptText, ability: "orders.manage", group: "sales", section: "sales", count: "orders" },
  { key: "productRequests", href: "/admin/product-requests", icon: PackageSearch, ability: "orders.manage", group: "sales", section: "sales", count: "productRequests" },
  { key: "customers", href: "/admin/customers", icon: UsersRound, ability: "customers.view", group: "sales", section: "sales" },
  { key: "traders", href: "/admin/traders", icon: Store, ability: "traders.manage", group: "sales", section: "sales", count: "traders" },
  { key: "products", href: "/admin/products", icon: Package, ability: "products.manage", group: "catalog", section: "catalog", count: "products" },
  { key: "categories", href: "/admin/categories", icon: FolderTree, ability: "catalog.manage", group: "catalog", section: "catalog" },
  { key: "brands", href: "/admin/brands", icon: Tags, ability: "catalog.manage", group: "catalog", section: "catalog" },
  { key: "optionTypes", href: "/admin/option-types", icon: SwatchBook, ability: "catalog.manage", group: "catalog", section: "catalog" },
  { key: "coupons", href: "/admin/coupons", icon: TicketPercent, ability: "coupons.manage", group: "marketing", section: "marketing" },
  { key: "content", href: "/admin/content/banners", icon: Images, ability: "content.manage", group: "marketing", section: "marketing" },
  { key: "announcement", href: "/admin/content/announcement", icon: Megaphone, ability: "settings.manage", group: "marketing", section: "marketing" },
  { key: "reviews", href: "/admin/content/reviews", icon: MessageSquareQuote, ability: "content.manage", group: "marketing", section: "marketing" },
  { key: "pages", href: "/admin/content/pages", icon: FileText, ability: "content.manage", group: "marketing", section: "marketing" },
  { key: "locations", href: "/admin/locations", icon: MapPin, ability: "locations.manage", group: "store", section: "system" },
  { key: "staff", href: "/admin/staff", icon: UserCog, ability: "staff.manage", group: "admin", section: "system" },
  { key: "audit", href: "/admin/audit", icon: History, ability: "audit.view", group: "admin", section: "system" },
  { key: "settings", href: "/admin/settings", icon: Settings, ability: "settings.manage", group: "admin", section: "system" },
];

export function visibleNav(abilities: readonly Ability[]): NavItem[] {
  return navItems.filter((item) => !item.ability || abilities.includes(item.ability));
}

/** The section a path belongs to (the longest matching href), for its colour, group and icon. */
export function navItemFor(pathname: string): NavItem | undefined {
  return [...navItems]
    .sort((a, b) => b.href.length - a.href.length)
    .find((item) => (item.href === "/admin" ? pathname === "/admin" : pathname === item.href || pathname.startsWith(`${item.href}/`)));
}

/** The colour family of any admin path: its section's; the account's password page is the admin group's; else home. */
export function sectionFor(pathname: string): Section {
  if (pathname === "/admin/password") return "system";
  return navItemFor(pathname)?.section ?? "home";
}
