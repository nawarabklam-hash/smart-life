"use client";

import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { navItemFor } from "@/features/admin/nav";

/**
 * The small section name above a page title (SectionHeader): the sidebar group's name ("التسويق"),
 * the home page's own name, nothing for a page outside them. Client only because it reads the URL.
 */
export function SectionName() {
  const t = useTranslations();
  const item = navItemFor(usePathname());
  if (!item) return null;
  const name = item.group === "main" ? t(`Nav.${item.key}`) : t(`NavGroup.${item.group}`);
  return <p className="text-[0.6875rem]/4 font-semibold text-sec-text">{name}</p>;
}
