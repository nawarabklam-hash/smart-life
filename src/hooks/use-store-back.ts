"use client";

import { useRouter } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";

// Navigation exposes only same-origin history. Some mobile browsers still have only History.
type TabNavigation = {
  currentEntry: { index: number } | null;
  entries(): { url: string | null }[];
};

function storePath(url: string) {
  const { pathname, origin } = new URL(url);
  if (origin !== location.origin) return null;
  const [, locale, ...parts] = pathname.split("/");
  if (!routing.locales.some((value) => value === locale)) return null;
  return "/" + parts.join("/");
}

/** Walk past a dismissed sign-in and duplicate entries for this page, never into another site. */
function previousStorePage(): number {
  const nav = (window as Window & { navigation?: TabNavigation }).navigation;
  const current = storePath(location.href);
  if (nav?.currentEntry) {
    const entries = nav.entries();
    const start = nav.currentEntry.index;
    for (let i = start - 1; i >= 0; i--) {
      const url = entries[i]?.url;
      const path = url && storePath(url);
      if (!path) break;
      if (path !== current && !path.startsWith("/auth/")) return start - i;
    }
    return 0;
  }

  // On older browsers use Back for in-app navigation, but not a direct landing with a
  // non-store referrer. History length alone also counts the blank tab or previous website.
  const initial = performance.getEntriesByType("navigation")[0]?.name;
  const inStore = (initial && storePath(initial) !== current) || (document.referrer && storePath(document.referrer));
  return inStore && history.length > 1 ? 1 : 0;
}

export function useStoreBack(fallback: string) {
  const router = useRouter();
  return () => {
    const steps = previousStorePage();
    if (steps) window.history.go(-steps);
    else router.replace(fallback);
  };
}
