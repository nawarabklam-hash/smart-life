import { CircleAlert, Info, TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const tones = {
  info: { box: "bg-brand-soft text-primary-on-soft", Icon: Info },
  warning: { box: "bg-warning-soft text-on-warning-soft", Icon: TriangleAlert },
  danger: { box: "bg-danger-soft text-on-danger-soft", Icon: CircleAlert },
} as const;

/**
 * A small coloured box with an icon (owner's cart spec: the notes under a cart line, the "remove
 * unavailable" box). `action` sits at the end (a "+3" button). `size`: "sm" 11px text and 10px
 * corners under a line, "md" 13px for a page-level notice.
 */
export function Notice({
  tone,
  children,
  action,
  size = "sm",
  className,
}: {
  tone: keyof typeof tones;
  children: ReactNode;
  action?: ReactNode;
  size?: "sm" | "md";
  className?: string;
}) {
  const { box, Icon } = tones[tone];
  return (
    <div
      className={cn(
        "flex items-center gap-2",
        size === "sm" ? "rounded-[10px] px-2.5 py-1.5 text-[11px]/4" : "rounded-card px-3 py-2.5 text-[13px]/5",
        box,
        className,
      )}
    >
      <Icon className={cn("shrink-0", size === "sm" ? "size-3.5" : "size-4.5")} aria-hidden />
      <div className="min-w-0 flex-1">{children}</div>
      {action}
    </div>
  );
}
