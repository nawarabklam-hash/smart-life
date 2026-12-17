import { siFacebook, siInstagram, siTelegram, siTiktok, siWhatsapp, siYoutube } from "simple-icons";
import { Link2 } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Brand icons (social networks and WhatsApp) from Simple Icons (CC0): Lucide has no brand icons.
 * Drawn in `currentColor`, sized by `className`. An unknown network falls back to a link icon.
 */
const brands = {
  facebook: siFacebook,
  instagram: siInstagram,
  telegram: siTelegram,
  tiktok: siTiktok,
  youtube: siYoutube,
  whatsapp: siWhatsapp,
} as const;

export function BrandIcon({ name, className }: { name: string; className?: string }) {
  const icon = brands[name as keyof typeof brands];
  if (!icon) return <Link2 className={cn("size-5", className)} aria-hidden />;
  return (
    <svg viewBox="0 0 24 24" className={cn("size-5 fill-current", className)} aria-hidden focusable="false">
      <path d={icon.path} />
    </svg>
  );
}
