"use client";

import { useLayoutEffect, useSyncExternalStore, type ComponentProps } from "react";
import { AnnouncementView } from "./AnnouncementView";

/** Which messages this visitor closed. Only their choice is kept here; the bar itself comes from the server. */
const STORAGE_KEY = "sl-announcement-closed";
const listeners = new Set<() => void>();
/** For a browser that refuses storage: closed until the page is loaded again. */
let closedNow: string | null = null;

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  window.addEventListener("storage", onChange);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onChange);
  };
}

function closedVersion(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY) ?? closedNow;
  } catch {
    return closedNow;
  }
}

function closeVersion(version: string) {
  closedNow = version;
  try {
    localStorage.setItem(STORAGE_KEY, version);
  } catch {
    // Storage off: closedNow keeps it for this visit.
  }
  listeners.forEach((listener) => listener());
}

/** `<` escaped: the version sits inside a <script>. */
const inScript = (value: string) => JSON.stringify(value).replace(/</g, "\\u003c");

/**
 * The bar with a × that this visitor's browser remembers, until the messages change (`version`).
 * The script runs while the page is read, so a closed bar never flashes (same way as ThemeScript,
 * which explains the script's `type`).
 */
export function ClosableAnnouncement({ version, closeLabel, ...view }: { version: string; closeLabel: string } & Omit<ComponentProps<typeof AnnouncementView>, "close">) {
  const closed = useSyncExternalStore(subscribe, () => closedVersion() === version, () => false);

  useLayoutEffect(() => {
    document.documentElement.toggleAttribute("data-announcement-closed", closed);
  }, [closed]);

  return (
    <>
      <script
        suppressHydrationWarning
        type={typeof window === "undefined" ? undefined : "application/json"}
        dangerouslySetInnerHTML={{
          __html: `try{if(localStorage.getItem(${inScript(STORAGE_KEY)})===${inScript(version)})document.documentElement.setAttribute("data-announcement-closed","")}catch(e){}`,
        }}
      />
      {closed ? null : (
        <div data-announcement>
          <AnnouncementView {...view} close={{ label: closeLabel, onClose: () => closeVersion(version) }} />
        </div>
      )}
    </>
  );
}
