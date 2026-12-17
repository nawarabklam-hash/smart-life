"use client";

import { ChevronRight } from "lucide-react";
import { useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

/**
 * "Back" to the page the customer came from (the browser's own history). Opened directly, with no
 * page before it in this tab, it goes to `fallback` instead (the home page by default).
 */
export function BackButton({ label, fallback = "/", className }: { label: string; fallback?: string; className?: string }) {
  const router = useRouter();
  const goBack = () => {
    if (window.history.length > 1) router.back();
    else router.push(fallback);
  };
  return (
    <button
      type="button"
      onClick={goBack}
      className={cn(
        "inline-flex min-h-11 items-center gap-1 self-start rounded-full pe-3 text-sm font-semibold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-primary",
        className,
      )}
    >
      <ChevronRight className="size-5 ltr:-scale-x-100" aria-hidden />
      {label}
    </button>
  );
}
