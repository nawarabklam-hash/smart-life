import { useTranslations } from "next-intl";
import type { OrderStatus } from "@/lib/api/types";
import { cn } from "@/lib/utils";
import { STATUS_TONE } from "../status";

const tones = {
  info: "bg-brand-soft text-primary-on-soft",
  success: "bg-success-soft text-on-success-soft",
  danger: "bg-danger-soft text-on-danger-soft",
  neutral: "bg-surface-muted text-fg-muted",
} as const;

/** An order's status as a coloured pill (owner's orders spec: colours in status.ts). */
export function StatusBadge({ status, className }: { status: OrderStatus; className?: string }) {
  const t = useTranslations("Orders.status");
  return (
    <span className={cn("inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-xs font-bold whitespace-nowrap", tones[STATUS_TONE[status]], className)}>
      {t(status)}
    </span>
  );
}
