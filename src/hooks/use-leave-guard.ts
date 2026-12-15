"use client";

import { useEffect } from "react";

/**
 * While `active` (unsaved changes): closing or reloading the tab asks the browser's question, and a
 * click on a link inside the app is stopped and handed to `onBlocked(href)`, so the page can ask
 * first (save / discard / stay) and then go there itself. Links that open elsewhere (new tab,
 * another site, a download, a modifier key) are left alone.
 */
export function useLeaveGuard(active: boolean, onBlocked: (href: string) => void) {
  useEffect(() => {
    if (!active) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    const click = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (!(link instanceof HTMLAnchorElement) || (link.target && link.target !== "_self") || link.hasAttribute("download")) return;
      const url = new URL(link.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      // A jump inside the same page (#anchor) loses nothing.
      if (url.pathname === window.location.pathname && url.search === window.location.search) return;
      event.preventDefault();
      event.stopPropagation();
      onBlocked(`${url.pathname}${url.search}${url.hash}`);
    };
    window.addEventListener("beforeunload", warn);
    document.addEventListener("click", click, true);
    return () => {
      window.removeEventListener("beforeunload", warn);
      document.removeEventListener("click", click, true);
    };
  }, [active, onBlocked]);
}
