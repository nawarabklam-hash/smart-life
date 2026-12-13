"use client";

import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import type { components } from "@/lib/api/schema";

type TraderStatus = components["schemas"]["TraderStatus"];

/** Same tones as the order statuses: amber waits for the owner, green has wholesale, red and grey lost it. */
const tone: Record<TraderStatus, string> = {
  pending: "bg-warning-soft text-warning",
  approved: "bg-success-soft text-success",
  rejected: "bg-danger-soft text-danger",
  suspended: "bg-muted text-soft-foreground",
};

/** A trader account's status (SRS §4.3), used by the customers and traders screens. */
export function TraderStatusBadge({ status, className }: { status: TraderStatus; className?: string }) {
  const t = useTranslations("TraderStatus");
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-full px-2.5 py-[3px] text-xs/[1.4] font-semibold whitespace-nowrap",
        tone[status],
        className,
      )}
    >
      {t(status)}
    </span>
  );
}
