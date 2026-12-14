"use client";

import { useState } from "react";
import { Package } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * A product's picture (an order item, a product in the list), or a box icon when there is none or it
 * fails to load (same idea as the store's ApiImage placeholder). Already resized by the server (WebP,
 * 320px wide), so a plain <img> avoids a second resize. Size with `className` (default 56px).
 */
export function Thumb({ src, className }: { src: string | undefined; className?: string }) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <span className={cn("flex size-14 shrink-0 items-center justify-center rounded-lg border border-dashed border-input bg-muted", className)}>
        <Package className="size-6 text-muted-foreground" aria-hidden />
      </span>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      width={56}
      height={56}
      loading="lazy"
      // An image that failed before the page's JS loaded never fires onError: checked when it mounts.
      ref={(img) => {
        if (img?.complete && img.naturalWidth === 0) setFailed(true);
      }}
      onError={() => setFailed(true)}
      className={cn("size-14 shrink-0 rounded-lg bg-muted object-cover", className)}
    />
  );
}
