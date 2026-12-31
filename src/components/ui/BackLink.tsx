import { ArrowLeft, ArrowRight } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

/**
 * A desktop "back one step" link above a page's title (owner, 2026-12-22): 13px, `primary`, underlined
 * under the mouse, its arrow pointing back in either direction. Phones have the page's top bar instead,
 * so it is hidden there.
 */
export function BackLink({ href, children, className }: { href: string; children: ReactNode; className?: string }) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-sm text-[0.8125rem] font-medium text-primary-on-soft hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary max-lg:hidden",
        className,
      )}
    >
      <ArrowRight className="size-4 ltr:hidden" aria-hidden />
      <ArrowLeft className="size-4 rtl:hidden" aria-hidden />
      {children}
    </Link>
  );
}
