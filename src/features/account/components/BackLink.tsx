"use client";

import { ChevronRight } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Link } from "@/i18n/navigation";
import { links, safeNext } from "@/lib/links";

export const backLinkClass =
  "inline-flex min-h-11 items-center gap-1 self-start rounded-full pe-3 text-sm font-semibold text-primary-on-soft hover:underline focus-visible:outline-2 focus-visible:outline-primary";

/**
 * "Back" on an account section (owner): to the page the customer opened it from, kept in the URL
 * (`?back=`, a store path only). Opened directly, the home page.
 */
export function BackLink({ label }: { label: string }) {
  const href = safeNext(useSearchParams().get("back"));
  return <BackLinkTo href={href} label={label} />;
}

export function BackLinkTo({ href = links.home(), label }: { href?: string; label: string }) {
  return (
    <Link href={href} className={backLinkClass}>
      <ChevronRight className="size-5 ltr:-scale-x-100" aria-hidden />
      {label}
    </Link>
  );
}
