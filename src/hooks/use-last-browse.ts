"use client";

import { useSyncExternalStore } from "react";

/**
 * The last category or product page this tab visited (owner, 2026-12-22: the cart's "Continue
 * shopping" goes back there). Kept in sessionStorage, so it lasts for the tab and needs no server.
 * Paths have no language prefix ("/c/phones?brand[]=2", "/p/iphone-15").
 */
const KEY = "sl:last-browse";

/** Is this path (without the language prefix) a page worth going back to? */
export function isBrowsePath(pathname: string): boolean {
  return pathname.startsWith("/c/") || pathname.startsWith("/p/");
}

export function rememberBrowse(path: string) {
  try {
    sessionStorage.setItem(KEY, path);
  } catch {
    // Storage off (private mode, full): "Continue shopping" falls back to the home page.
  }
}

function read(): string | null {
  try {
    return sessionStorage.getItem(KEY);
  } catch {
    return null;
  }
}

// sessionStorage changes in this tab only by our own navigation, which re-renders anyway.
const subscribe = () => () => {};

/** The remembered path, or null (on the server, before hydration, or when there is none). */
export function useLastBrowse(): string | null {
  return useSyncExternalStore(subscribe, read, () => null);
}
