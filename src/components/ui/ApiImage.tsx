"use client";

import { useState } from "react";
import type { components } from "@/lib/api/schema";
import { cn } from "@/lib/utils";
import { Logo } from "./Logo";

type Image = components["schemas"]["Image"];

/**
 * An image from the API: three WebP widths (320, 800, 1600), the browser picks one from `sizes`.
 * Lazy unless `priority`. A broken image becomes a quiet placeholder (CLAUDE.md, Store rules):
 * the faded logo mark (30% wide) in the middle of the box (owner's decision), the alt text kept for screen readers.
 */
export function ApiImage({
  image,
  alt,
  sizes,
  priority = false,
  onFail,
  className,
}: {
  image: Image;
  alt: string;
  sizes: string;
  priority?: boolean;
  /** Told once when the picture cannot load, for a caller that hides it rather than show the placeholder. */
  onFail?: () => void;
  className?: string;
}) {
  const [failed, setFailedState] = useState(false);
  const setFailed = () => {
    if (failed) return;
    setFailedState(true);
    onFail?.();
  };

  if (failed) {
    return (
      <div className={cn("grid place-items-center bg-surface-muted", className)} role="img" aria-label={alt}>
        <Logo withText={false} title="" className="h-auto w-[30%] opacity-25" />
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element -- the API already serves sized WebP files
    <img
      src={image.md}
      srcSet={`${image.sm} 320w, ${image.md} 800w, ${image.lg} 1600w`}
      sizes={sizes}
      alt={alt}
      width={image.width ?? undefined}
      height={image.height ?? undefined}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : undefined}
      decoding="async"
      onError={setFailed}
      // A picture from the server's HTML can fail before React is ready, so onError never fires:
      // a finished image with no width is a broken one.
      ref={(img) => {
        if (img?.complete && img.naturalWidth === 0) setFailed();
      }}
      className={className}
    />
  );
}
