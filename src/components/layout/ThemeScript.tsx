"use client";

import { useLayoutEffect } from "react";
import { applySavedTheme, THEME_STORAGE_KEY } from "@/hooks/use-theme";

/**
 * Runs before the first paint, so the page opens in the right mode with no white flash
 * (owner's store-shell spec): the customer's saved choice, else the device's setting.
 * It only reads localStorage (a display preference, nothing secret).
 */
const script = `(function(){try{var t=localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)});var d=t?t==="dark":window.matchMedia("(prefers-color-scheme: dark)").matches;document.documentElement.classList.toggle("dark",d)}catch(e){}})()`;

/**
 * The server sends a normal script, which the browser runs while it reads the HTML. In the browser
 * the same element gets `type="application/json"`: React keeps the server's element when it
 * hydrates (suppressHydrationWarning: the type differs on purpose), and if it ever draws the page
 * again from scratch (dev error recovery, Fast Refresh) it sees a data block, not a script, so it
 * does not warn "Encountered a script tag". The mode is already set by then.
 */
export function ThemeScript() {
  // Drawn again in the browser (switching language re-renders the root layout and resets <html>'s
  // class): put the mode back before the paint. On a first load it only repeats the script's work.
  useLayoutEffect(() => {
    applySavedTheme();
  }, []);

  return (
    <script
      suppressHydrationWarning
      type={typeof window === "undefined" ? undefined : "application/json"}
      dangerouslySetInnerHTML={{ __html: script }}
    />
  );
}
