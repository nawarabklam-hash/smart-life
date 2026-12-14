"use client";

import { useEffect } from "react";

/**
 * While `active` (a form with unsaved changes), the browser asks before closing or reloading the tab.
 * Links inside the app are not covered: Next has no way to stop a client navigation.
 */
export function useLeaveWarning(active: boolean) {
  useEffect(() => {
    if (!active) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [active]);
}
