import Image from "next/image";
import { cn } from "@/lib/utils";

export type CollagePhoto = {
  src: string;
  /** "wide" spans two columns, "tall" spans two rows. Omit for a single cell. */
  span?: "wide" | "tall";
  /** next/image `sizes` for this cell (it depends on the page layout, so the caller decides). */
  sizes: string;
};

const spanClass = { wide: "col-span-2", tall: "row-span-2" } as const;

/**
 * Static bento grid of decorative photos (no animation, no hover). Three columns; the parent
 * gives it a height. Images are decorative, so alt is empty. Only the first one is preloaded.
 * `itemClassName` sets the ring colour (and anything else) per page, so the grid holds no colours.
 */
export function PhotoCollage({
  photos,
  className,
  itemClassName,
}: {
  photos: CollagePhoto[];
  className?: string;
  itemClassName?: string;
}) {
  return (
    <div className={cn("grid grid-flow-dense grid-cols-3 gap-3", className)}>
      {photos.map((photo, index) => (
        <div
          key={photo.src}
          className={cn(
            "relative overflow-hidden rounded-2xl shadow-lg ring-1",
            photo.span && spanClass[photo.span],
            itemClassName,
          )}
        >
          <Image src={photo.src} alt="" fill sizes={photo.sizes} preload={index === 0} className="object-cover" />
        </div>
      ))}
    </div>
  );
}
