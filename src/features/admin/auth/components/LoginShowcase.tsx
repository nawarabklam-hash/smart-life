import Image from "next/image";
import type { StaticImageData } from "next/image";
import { enterAnimation } from "@/lib/motion";
import { cn } from "@/lib/utils";
import earbuds from "@/assets/login/earbuds.webp";
import laptop from "@/assets/login/laptop.webp";
import phone from "@/assets/login/phone.webp";
import watch from "@/assets/login/watch.webp";

/**
 * Cut-out products layered on the brand panel: laptop at the back, phone, watch and earbuds in
 * front. Decorative (alt=""), static after the entrance. The panel only shows from `lg` up and
 * the container is at most 448px wide, so `sizes` are fixed pixel widths ("1px" below `lg`,
 * where the panel is hidden). Not preloaded: lazy images in a hidden panel are never fetched.
 */
export function LoginShowcase({ className }: { className?: string }) {
  return (
    <div className={cn("relative aspect-[5/4] w-full max-w-md", className)}>
      <Piece src={laptop} sizes="(min-width: 1024px) 350px, 1px" className="inset-x-0 top-0 mx-auto w-[78%] delay-150" />
      <Piece src={watch} sizes="(min-width: 1024px) 144px, 1px" className="bottom-[2%] start-0 w-[32%] -rotate-6 delay-300" />
      <Piece src={earbuds} sizes="(min-width: 1024px) 126px, 1px" className="bottom-[3%] start-[33%] w-[28%] delay-400" />
      <Piece src={phone} sizes="(min-width: 1024px) 108px, 1px" className="end-[4%] bottom-0 w-[24%] rotate-6 delay-500" />
    </div>
  );
}

function Piece({ src, sizes, className }: { src: StaticImageData; sizes: string; className: string }) {
  return <Image src={src} alt="" sizes={sizes} className={cn("absolute h-auto drop-shadow-2xl", enterAnimation, className)} />;
}
