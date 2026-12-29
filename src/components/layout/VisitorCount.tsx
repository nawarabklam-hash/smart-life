"use client";

import { usePathname } from "next/navigation";
import Script from "next/script";
import { Suspense, useEffect } from "react";
import { analytics, pageForAnalytics } from "@/lib/analytics";

declare global {
  interface Window {
    dataLayer?: unknown[];
  }
}

/** Google's own queue function: its script reads `arguments` objects, not arrays. */
function gtag(...args: unknown[]): void;
function gtag() {
  // eslint-disable-next-line prefer-rest-params
  (window.dataLayer ??= []).push(arguments);
}

/**
 * Google Analytics (lib/analytics.ts). Renders nothing, and Google's script loads last, when the
 * browser is idle, so it does not slow the page. We send each page view ourselves, with a cleaned
 * address: "Enhanced measurement" must stay off in the Google panel, or views are counted twice and
 * with the full address. Reading the URL waits inside <Suspense> (Cache Components).
 */
export function VisitorCount() {
  return (
    <>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${analytics.id}`} strategy="lazyOnload" />
      <Suspense fallback={null}>
        <PageViews />
      </Suspense>
    </>
  );
}

/** The last page counted: the "came from" of the next one. */
let previous: string | undefined;

/** A page from outside the store. One of ours is left out: its full address may carry a token. */
function outsideReferrer(): string {
  return document.referrer && new URL(document.referrer).origin !== location.origin ? document.referrer : "";
}

/** Sends one page view, and starts Google Analytics with the first. */
function countView() {
  const page = { ...pageForAnalytics(location.href, document.title), page_referrer: previous ?? outsideReferrer() };
  if (previous === undefined) {
    gtag("js", new Date());
    gtag("config", analytics.id, { ...page, send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false });
  }
  // Google's own events (time on page) use these values too.
  gtag("set", page);
  gtag("event", "page_view", page);
  previous = page.page_location;
}

const TITLE_CHECK_MS = 300;
const TITLE_CHECKS = 10;

function PageViews() {
  const pathname = usePathname();
  useEffect(() => {
    let checks = 0;
    // The new page's title may stream in after the page itself: wait for it, three seconds at most.
    const timer = setInterval(() => {
      checks += 1;
      if (!document.title && checks < TITLE_CHECKS) return;
      clearInterval(timer);
      countView();
    }, TITLE_CHECK_MS);
    return () => clearInterval(timer);
  }, [pathname]);
  return null;
}
