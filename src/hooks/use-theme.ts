"use client";

import { useSyncExternalStore } from "react";

export type Theme = "light" | "dark";

/** localStorage key of the customer's own choice. No choice: the device's setting (ThemeScript). */
export const THEME_STORAGE_KEY = "sl-theme";

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => observer.disconnect();
}

function snapshot(): Theme {
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

/**
 * Puts the saved mode back on the page (the same rule as ThemeScript: the saved choice, else the
 * device's setting). For when React draws the root again in the browser (switching language),
 * which drops the class the server's script had set.
 */
export function applySavedTheme() {
  let saved: string | null = null;
  try {
    saved = localStorage.getItem(THEME_STORAGE_KEY);
  } catch {
    // Storage off: fall back to the device's setting.
  }
  const dark = saved ? saved === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
  document.documentElement.classList.toggle("dark", dark);
}

/** Switches the page's mode now and remembers the choice on this device. */
export function setTheme(theme: Theme) {
  document.documentElement.classList.toggle("dark", theme === "dark");
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Private mode or storage off: the choice lasts for this page only.
  }
}

/**
 * The current mode, read from the class ThemeScript set before the first paint. `null` on the
 * server and during hydration, so server and browser render the same thing.
 */
export function useTheme(): Theme | null {
  return useSyncExternalStore(subscribe, snapshot, () => null);
}
