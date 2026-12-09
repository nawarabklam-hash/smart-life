import Image from "next/image";
import { cn } from "@/lib/utils";

export type CollagePhoto = {
  src: string;
  /** next/image `sizes` for this cell (it depends on the page layout, so the caller decides). */
  sizes: string;
  /** Extra classes for this image, e.g. an object position that keeps the subject in view. */
  imageClassName?: string;
};

/**
 * Static grid of decorative photos (no animation, no hover). The caller sets the columns
 * (`className`) and the cell shape, ring colour and the like (`itemClassName`), so the grid
 * holds no layout or colour choices of its own. Alt is empty (decorative). Only the first
 * image is preloaded.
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
    <div className={cn("grid gap-3", className)}>
      {photos.map((photo, index) => (
        <div key={photo.src} className={cn("relative overflow-hidden rounded-2xl shadow-lg ring-1", itemClassName)}>
          <Image
            src={photo.src}
            alt=""
            fill
            sizes={photo.sizes}
            preload={index === 0}
            className={cn("object-cover object-center", photo.imageClassName)}
          />
        </div>
      ))}
    </div>
  );
}
