"use client";

import { useLocale } from "next-intl";
import { useEffect } from "react";
import { syncSession } from "../actions";

/**
 * Rendered by the header only when the session cookies are out of date (isSessionOutdated): a page
 * cannot write cookies while it renders, a server action can. Renders nothing.
 */
export function SessionSync() {
  const locale = useLocale();
  useEffect(() => {
    void syncSession(locale).catch(() => undefined); // offline: the next page tries again
  }, [locale]);
  return null;
}
