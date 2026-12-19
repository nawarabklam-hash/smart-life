"use client";

import { ChevronLeft, ChevronRight, ZoomIn } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, type MouseEvent, type RefObject } from "react";
import { ApiImage } from "@/components/ui/ApiImage";
import { FullscreenDialog } from "@/components/ui/FullscreenDialog";
import { Logo } from "@/components/ui/Logo";
import type { ProductImage } from "@/lib/api/types";
import { cn } from "@/lib/utils";

/**
 * The product pictures (owner's product spec, SRS §2.6). One square track that scrolls sideways
 * with snap points, so a finger swipes it natively on phones (no slider library); dots and a "1/8"
 * counter follow it. On desktop a column of thumbnails moves it. A tap opens the full-screen viewer.
 * The first picture loads first, the rest lazily (three WebP sizes from the server, ApiImage).
 * Every picture of the product shows, cover first; picking a colour scrolls to its first picture
 * (`showImageId`), the list itself never changes.
 */
export function ProductGallery({ images: all, alts: allAlts, showImageId }: { images: ProductImage[]; alts: string[]; showImageId: number | null }) {
  const t = useTranslations("Product");
  const shell = useTranslations("Shell");
  const trackRef = useRef<HTMLUListElement>(null);
  // Pictures that failed to load leave the gallery (owner's decision): the thumbnails, the dots and
  // the "1/8" count only show the ones that work. When none works, the faded logo box shows.
  const [broken, setBroken] = useState<ReadonlySet<number>>(() => new Set());
  const markBroken = (id: number) => setBroken((was) => (was.has(id) ? was : new Set(was).add(id)));
  const working = all.flatMap((image, i) => (broken.has(image.id) ? [] : [{ image, alt: allAlts[i] }]));
  const images = working.map((each) => each.image);
  const alts = working.map((each) => each.alt);
  const index = Math.min(useSlideIndex(trackRef, 0, images.length), Math.max(images.length - 1, 0));
  const showAt = showImageId === null ? -1 : images.findIndex((image) => image.id === showImageId);

  // A colour was picked: bring its first picture into view (the list itself never changes).
  useEffect(() => {
    if (showAt >= 0) showSlide(trackRef, showAt);
  }, [showAt]);
  const [viewerAt, setViewerAt] = useState<number | null>(null);

  if (images.length === 0) {
    return (
      <div
        className="mx-auto grid aspect-square w-full max-w-[calc(100dvh-10rem)] place-items-center rounded-gallery bg-surface-muted lg:mx-0 lg:w-[min(560px,calc(100dvh-15rem))] lg:max-w-none"
        role="img"
        aria-label={t("noImage")}
      >
        <Logo withText={false} title="" className="h-auto w-[30%] opacity-25" />
      </div>
    );
  }

  const many = images.length > 1;

  return (
    <div className="lg:flex lg:items-start lg:gap-3">
      {many ? (
        <ul className="hidden max-h-[calc(100dvh-10rem)] w-16 shrink-0 flex-col gap-2 overflow-y-auto lg:flex">
          {images.map((image, i) => (
            <li key={image.id}>
              <button
                type="button"
                onClick={() => showSlide(trackRef, i)}
                aria-label={t("showImage", { index: i + 1 })}
                aria-current={i === index ? "true" : undefined}
                className={cn(
                  "block size-16 overflow-hidden rounded-thumb border bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
                  // 2px when chosen (border + inner ring), 1px otherwise, so nothing moves.
                  i === index ? "border-primary ring-1 ring-primary ring-inset" : "border-border hover:border-control-border",
                )}
              >
                <ApiImage image={image} alt="" sizes="64px" onFail={() => markBroken(image.id)} className="size-full object-contain" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      {/*
        The square is never taller than the screen (owner's decision): its width is capped at the
        screen height less the header and breadcrumb (less 160px on phones, 240px on desktop). On
        desktop the pictures take 560px at most, thumbnails (64px + 12px) included, and the column is
        exactly as wide as they are drawn, so the space before the info column stays the grid's gap.
      */}
      <div
        className={cn(
          "relative mx-auto w-full max-w-[calc(100dvh-10rem)] min-w-0 lg:mx-0 lg:max-w-none",
          many ? "lg:w-[min(484px,calc(100dvh-15rem))]" : "lg:w-[min(560px,calc(100dvh-15rem))]",
        )}
      >
        <ul
          ref={trackRef}
          aria-label={t("gallery")}
          className="flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain rounded-gallery bg-surface-muted [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {images.map((image, i) => (
            <li key={image.id} data-index={i} className="aspect-square w-full shrink-0 snap-start snap-always">
              <button
                type="button"
                onClick={() => setViewerAt(i)}
                aria-label={`${alts[i]}. ${t("openViewer")}`}
                className="size-full cursor-zoom-in focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
              >
                <ApiImage
                  image={image}
                  alt={alts[i]}
                  sizes="(min-width: 1280px) 640px, (min-width: 1024px) 50vw, 100vw"
                  priority={i === 0}
                  onFail={() => markBroken(image.id)}
                  className="size-full object-contain"
                />
              </button>
            </li>
          ))}
        </ul>
        {many ? (
          <p
            className="pointer-events-none absolute start-3 bottom-3 rounded-full bg-surface/85 px-2 py-0.5 text-xs font-semibold lg:hidden"
            aria-hidden
          >
            <span dir="ltr">
              {index + 1}/{images.length}
            </span>
          </p>
        ) : null}
      </div>

      {many ? (
        <div className="mt-3 flex justify-center gap-1.5 lg:hidden" aria-hidden>
          {images.map((image, i) => (
            <span
              key={image.id}
              className={cn(
                "h-1.5 rounded-full transition-[width] duration-200 motion-reduce:transition-none",
                i === index ? "w-4 bg-primary" : "w-1.5 bg-border",
              )}
            />
          ))}
        </div>
      ) : null}

      <FullscreenDialog open={viewerAt !== null} onOpenChange={(open) => !open && setViewerAt(null)} title={t("gallery")} closeLabel={shell("close")}>
        {viewerAt !== null ? <Viewer images={images} alts={alts} start={viewerAt} /> : null}
      </FullscreenDialog>
    </div>
  );
}

/**
 * The full-screen pictures: the same swipe track at screen size, arrows on desktop, and a zoom that
 * opens the large picture at 2.5x where it was tapped; drag (or scroll) to look around, tap to leave.
 */
function Viewer({ images, alts, start }: { images: ProductImage[]; alts: string[]; start: number }) {
  const t = useTranslations("Product");
  const trackRef = useRef<HTMLUListElement>(null);
  const zoomRef = useRef<HTMLDivElement>(null);
  const index = useSlideIndex(trackRef, start, images.length);
  const [zoomAt, setZoomAt] = useState<{ x: number; y: number } | null>(null);

  // Open on the picture that was tapped.
  useEffect(() => {
    showSlide(trackRef, start, "instant");
  }, [start]);

  // Zoomed in: bring the tapped point to the middle.
  useEffect(() => {
    const pane = zoomRef.current;
    if (!pane || !zoomAt) return;
    pane.scrollLeft = zoomAt.x * pane.scrollWidth - pane.clientWidth / 2;
    pane.scrollTop = zoomAt.y * pane.scrollHeight - pane.clientHeight / 2;
  }, [zoomAt]);

  const zoomIn = (event: MouseEvent<HTMLElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const x = event.clientX ? (event.clientX - box.left) / box.width : 0.5;
    const y = event.clientY ? (event.clientY - box.top) / box.height : 0.5;
    setZoomAt({ x, y });
  };

  const many = images.length > 1;
  const zoomButton =
    "grid size-11 place-items-center rounded-full bg-surface/90 shadow-sm hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-primary";

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <ul
        ref={trackRef}
        className="flex min-h-0 flex-1 snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {images.map((image, i) => (
          <li key={image.id} data-index={i} className="grid h-full w-full shrink-0 snap-start snap-always place-items-center p-4">
            <button
              type="button"
              onClick={zoomIn}
              aria-label={`${alts[i]}. ${t("zoomIn")}`}
              className="grid size-full cursor-zoom-in place-items-center"
            >
              <ApiImage image={image} alt={alts[i]} sizes="100vw" priority={i === start} className="max-h-full max-w-full object-contain" />
            </button>
          </li>
        ))}
      </ul>
      <div className="flex items-center justify-center gap-4 pt-2 pb-[calc(1rem+env(safe-area-inset-bottom,0px))]">
        {many ? (
          <button
            type="button"
            onClick={() => showSlide(trackRef, Math.max(index - 1, 0))}
            disabled={index === 0}
            className={cn(zoomButton, "disabled:opacity-40")}
          >
            <ChevronLeft className="size-5 ltr:hidden" aria-hidden />
            <ChevronRight className="size-5 rtl:hidden" aria-hidden />
            <span className="sr-only">{t("previous")}</span>
          </button>
        ) : null}
        {many ? (
          <p className="min-w-12 text-center text-sm font-semibold" aria-live="polite">
            <span className="sr-only">{t("imageCount", { index: index + 1, total: images.length })}</span>
            <span dir="ltr" aria-hidden>
              {index + 1}/{images.length}
            </span>
          </p>
        ) : null}
        {many ? (
          <button
            type="button"
            onClick={() => showSlide(trackRef, Math.min(index + 1, images.length - 1))}
            disabled={index === images.length - 1}
            className={cn(zoomButton, "disabled:opacity-40")}
          >
            <ChevronRight className="size-5 ltr:hidden" aria-hidden />
            <ChevronLeft className="size-5 rtl:hidden" aria-hidden />
            <span className="sr-only">{t("next")}</span>
          </button>
        ) : null}
        <button type="button" onClick={() => setZoomAt({ x: 0.5, y: 0.5 })} className={zoomButton}>
          <ZoomIn className="size-5" aria-hidden />
          <span className="sr-only">{t("zoomIn")}</span>
        </button>
      </div>
      {/* Over the track, which stays mounted underneath, so its place is kept when zooming out. */}
      {zoomAt ? (
        // Left to right on purpose: scroll positions are simpler, and a picture has no direction.
        <div ref={zoomRef} dir="ltr" className="absolute inset-0 z-10 overflow-auto overscroll-contain bg-surface">
          <button type="button" onClick={() => setZoomAt(null)} aria-label={t("zoomOut")} className="block w-[250%] max-w-none cursor-zoom-out">
            <ApiImage image={images[index]} alt={alts[index]} sizes="250vw" priority className="w-full" />
          </button>
        </div>
      ) : null}
    </div>
  );
}

/** Scrolls a snap track to one slide (in either direction, so no scrollLeft sums). */
function showSlide(trackRef: RefObject<HTMLUListElement | null>, index: number, behavior: ScrollBehavior = "smooth") {
  const slide = trackRef.current?.children[index];
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  slide?.scrollIntoView({ behavior: still ? "instant" : behavior, block: "nearest", inline: "start" });
}

/** Which slide of a snap track is in view, from an IntersectionObserver on its slides. */
function useSlideIndex(trackRef: RefObject<HTMLUListElement | null>, initial: number, count: number): number {
  const [index, setIndex] = useState(initial);
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setIndex(Number((entry.target as HTMLElement).dataset.index));
        }
      },
      { root: track, threshold: 0.6 },
    );
    for (const slide of Array.from(track.children)) observer.observe(slide);
    return () => observer.disconnect();
    // Observed again when slides leave (a broken picture), so the new ones are watched.
  }, [trackRef, count]);
  return index;
}
