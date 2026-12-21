import { useLocale, useTranslations } from "next-intl";
import type { Order, OrderStatus } from "@/lib/api/types";
import { formatStoreDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { stepsAhead } from "../status";

type Dot = "done" | "current" | "rejected" | "cancelled" | "ahead";

const dots: Record<Dot, string> = {
  done: "bg-on-success-soft",
  current: "bg-primary ring-4 ring-brand-soft",
  rejected: "bg-danger ring-4 ring-danger-soft",
  cancelled: "bg-fg-muted",
  ahead: "border-2 border-checkbox-border bg-surface",
};

type Step = { key: string; status: OrderStatus; dot: Dot; at?: string; reason?: { label: string; text: string } };

/**
 * The order's way so far, top to bottom (owner's orders spec), on the success page and the order page.
 * The contract's `timeline` gives the steps that happened, each with its time: those are green, the
 * last one is the current step (blue, red for a rejected receipt, grey once cancelled, green once
 * delivered). The steps still ahead (status.ts) are empty grey circles without a time.
 */
export function OrderTimeline({ order }: { order: Pick<Order, "status" | "timeline" | "submitted_at" | "cancel_reason"> }) {
  const t = useTranslations("Orders");
  const locale = useLocale() as "ar" | "en";

  const happened = [...order.timeline].sort((a, b) => a.at.localeCompare(b.at));
  // A brand-new order may not have its first entry yet: its status, from when it was sent.
  const entries = happened.length > 0 ? happened : [{ to_status: order.status, at: order.submitted_at, reason: null }];

  const steps: Step[] = entries.map((entry, index) => {
    const last = index === entries.length - 1;
    const status = entry.to_status;
    const dot: Dot = !last
      ? "done"
      : status === "RECEIPT_REJECTED"
        ? "rejected"
        : status === "CANCELLED"
          ? "cancelled"
          : status === "DELIVERED"
            ? "done"
            : "current";
    const reasonText = status === "CANCELLED" ? (order.cancel_reason ?? entry.reason) : entry.reason;
    return {
      key: `${status}-${entry.at}`,
      status,
      dot,
      at: entry.at,
      reason: reasonText ? { label: status === "CANCELLED" ? t("timeline.cancelReason") : t("timeline.reason"), text: reasonText } : undefined,
    };
  });
  for (const status of stepsAhead(order.status)) steps.push({ key: status, status, dot: "ahead" });

  return (
    <ol className="flex flex-col">
      {steps.map((step, index) => (
        <li key={step.key} className="relative flex gap-3 pb-5 last:pb-0" aria-current={step.dot === "current" ? "step" : undefined}>
          {/* The line down to the next step. */}
          {index < steps.length - 1 ? <span className="absolute start-[7px] top-5 bottom-0 w-0.5 bg-border" aria-hidden /> : null}
          <span className={cn("relative mt-1 size-4 shrink-0 rounded-full", dots[step.dot])} aria-hidden />
          <div className="min-w-0 flex-1">
            <p className={cn("text-sm font-semibold", step.dot === "ahead" && "font-normal text-fg-muted")}>{t(`status.${step.status}`)}</p>
            {step.at ? (
              <p className="mt-0.5 text-xs text-fg-muted">
                <time dateTime={step.at}>{formatStoreDateTime(step.at, locale)}</time>
              </p>
            ) : null}
            {step.reason ? (
              <p className="mt-1.5 text-[13px]/5">
                <span className="font-semibold">{step.reason.label}: </span>
                {step.reason.text}
              </p>
            ) : null}
          </div>
        </li>
      ))}
    </ol>
  );
}
