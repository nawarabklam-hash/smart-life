import { Music2, Send } from "lucide-react";
import { cn } from "@/lib/utils";
import type { SocialNetwork } from "../schemas";

/**
 * A small mark per social network, in the text colour. Lucide has no brand logos, so Facebook,
 * Instagram and YouTube are simple drawings in Lucide's style; Telegram and TikTok use Lucide's
 * paper plane and music note.
 */
export function SocialIcon({ network, className }: { network: SocialNetwork; className?: string }) {
  const box = cn("size-4.5 shrink-0", className);
  if (network === "telegram") return <Send className={box} aria-hidden />;
  if (network === "tiktok") return <Music2 className={box} aria-hidden />;
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={box} aria-hidden>
      {network === "facebook" ? (
        <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
      ) : network === "instagram" ? (
        <>
          <rect x="2" y="2" width="20" height="20" rx="5" />
          <circle cx="12" cy="12" r="4" />
          <path d="M17.5 6.5h.01" />
        </>
      ) : (
        <>
          <path d="M2.5 17a24 24 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.6 49.6 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24 24 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.6 49.6 0 0 1-16.2 0A2 2 0 0 1 2.5 17" />
          <path d="m10 15 5-3-5-3z" />
        </>
      )}
    </svg>
  );
}
