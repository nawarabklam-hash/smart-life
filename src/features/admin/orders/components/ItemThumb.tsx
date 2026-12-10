"use client";

import { Package } from "lucide-react";
import { useState } from "react";

/**
 * An order item's picture, or a box icon when there is none or it fails to load (same idea as the
 * store's ApiImage placeholder). Already resized by the server (WebP, 320px wide), so a plain <img>
 * avoids a second resize.
 */
export function ItemThumb({ src }: { src: string | undefined }) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <span className="flex size-14 shrink-0 items-center justify-center rounded-lg bg-muted">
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
      onError={() => setFailed(true)}
      className="size-14 shrink-0 rounded-lg bg-muted object-cover"
    />
  );
}
