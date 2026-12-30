import { siFacebook, siInstagram, siTelegram, siTiktok, siWhatsapp, siYoutube } from "simple-icons";
import { Link2 } from "lucide-react";
import { useId } from "react";
import { cn } from "@/lib/utils";

/**
 * Brand icons (social networks and WhatsApp) from Simple Icons (CC0): Lucide has no brand icons.
 * Sized by `className`. One colour (`currentColor`) by default; `coloured` draws the network's own
 * colours (owner, 2026-12-30: the footer). An unknown network falls back to a link icon.
 */
const brands = {
  facebook: siFacebook,
  instagram: siInstagram,
  telegram: siTelegram,
  tiktok: siTiktok,
  youtube: siYoutube,
  whatsapp: siWhatsapp,
} as const;

type Brand = keyof typeof brands;

export function BrandIcon({ name, coloured = false, className }: { name: string; coloured?: boolean; className?: string }) {
  const icon = brands[name as Brand];
  if (!icon) return <Link2 className={cn("size-5", className)} aria-hidden />;
  return (
    <svg viewBox="0 0 24 24" className={cn("size-5 fill-current", className)} aria-hidden focusable="false">
      {coloured ? <ColouredBrand name={name as Brand} path={icon.path} /> : <path d={icon.path} />}
    </svg>
  );
}

/** The shapes cut out of a logo (Facebook's "f", the play triangle) are white in both modes, so a white shape sits behind. */
function ColouredBrand({ name, path }: { name: Brand; path: string }) {
  const gradient = useId();
  switch (name) {
    case "facebook":
      return (
        <>
          <circle cx="12" cy="12" r="11" className="fill-social-glyph" />
          <path d={path} className="fill-social-facebook" />
        </>
      );
    case "telegram":
      return (
        <>
          <circle cx="12" cy="12" r="11" className="fill-social-glyph" />
          <path d={path} className="fill-social-telegram" />
        </>
      );
    case "youtube":
      return (
        <>
          <rect x="8" y="7" width="9" height="10" className="fill-social-glyph" />
          <path d={path} className="fill-social-youtube" />
        </>
      );
    case "instagram":
      return (
        <>
          <linearGradient id={gradient} x1="0" y1="1" x2="1" y2="0">
            <stop offset="0" className="[stop-color:var(--color-social-instagram-1)]" />
            <stop offset="0.5" className="[stop-color:var(--color-social-instagram-2)]" />
            <stop offset="1" className="[stop-color:var(--color-social-instagram-3)]" />
          </linearGradient>
          <path d={path} fill={`url(#${gradient})`} />
        </>
      );
    case "tiktok":
      return (
        <>
          <path d={path} transform="translate(-0.7 -0.5)" className="fill-social-tiktok-cyan" />
          <path d={path} transform="translate(0.7 0.5)" className="fill-social-tiktok-red" />
          <path d={path} className="fill-social-tiktok" />
        </>
      );
    case "whatsapp":
      return <path d={path} className="fill-social-whatsapp" />;
  }
}
