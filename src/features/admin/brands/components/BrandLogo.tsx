"use client";

import { useState } from "react";
import type { components } from "@/lib/api/schema";
import { cn } from "@/lib/utils";

/**
 * A brand's logo from the server (its smallest WebP) in a 44px box with 10px corners (owner's design).
 * Without one, or when it does not load: the first letter of the English name (else the Arabic one).
 */
export function BrandLogo({
  logo,
  name,
  className,
}: {
  logo?: components["schemas"]["Image"] | null;
  /** The name whose first letter stands in for a missing logo. */
  name: string;
  className?: string;
}) {
  const [failed, setFailed] = useState<string>();
  const box = "flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-[10px]";

  if (!logo || failed === logo.sm) {
    return (
      <span aria-hidden className={cn(box, "bg-tab-count text-[0.9375rem] font-bold text-chip-ink", className)}>
        {[...name.trim()][0]?.toUpperCase() ?? "?"}
      </span>
    );
  }
  return (
    <span className={cn(box, "bg-card ring-1 ring-foreground/10", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element -- already resized by the server. */}
      <img
        src={logo.sm}
        alt=""
        loading="lazy"
        // An image that failed before the page's JS loaded never fires onError: checked when it mounts.
        ref={(img) => {
          if (img?.complete && img.naturalWidth === 0) setFailed(logo.sm);
        }}
        onError={() => setFailed(logo.sm)}
        className="size-full object-contain p-1"
      />
    </span>
  );
}
