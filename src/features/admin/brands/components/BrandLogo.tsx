"use client";

import { useState } from "react";
import { ImageOff } from "lucide-react";
import type { components } from "@/lib/api/schema";
import { cn } from "@/lib/utils";

/**
 * A brand's logo from the server (its smallest WebP), contained in a light box; a placeholder when
 * there is none or it does not load.
 */
export function BrandLogo({ logo, className }: { logo?: components["schemas"]["Image"] | null; className?: string }) {
  const [failed, setFailed] = useState(false);

  return (
    <span className={cn("flex shrink-0 items-center justify-center overflow-hidden rounded-md bg-background ring-1 ring-foreground/10", className)}>
      {logo && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={logo.sm}
          alt=""
          loading="lazy"
          // An image that failed before the page's JS loaded never fires onError: checked when it mounts.
          ref={(img) => {
            if (img?.complete && img.naturalWidth === 0) setFailed(true);
          }}
          onError={() => setFailed(true)}
          className="size-full object-contain p-1"
        />
      ) : (
        <ImageOff className="size-5 text-muted-foreground" aria-hidden />
      )}
    </span>
  );
}
