"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Copy } from "lucide-react";
import { Badge } from "@/components/admin/Badge";
import { useToast } from "@/components/admin/Toast";
import { Switch } from "@/components/admin/ui/switch";
import { ApiError } from "@/lib/api/errors";
import { formatCount, formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useSaveCoupon } from "../hooks";
import { couponTiming, type Coupon } from "../schemas";

/** Small pieces of a coupon, shared by its list (table and cards) and its page. */

/** The code in monospace, with a small copy button (owner's design). */
export function CouponCode({ code, className }: { code: string; className?: string }) {
  const t = useTranslations("Coupons");
  const toast = useToast();

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      toast.show({ kind: "success", text: t("copied") });
    } catch {
      toast.show({ kind: "error", text: t("copyFailed") });
    }
  }

  return (
    <span className={cn("inline-flex items-center gap-1", className)}>
      <bdi dir="ltr" className="font-mono font-semibold">
        {code}
      </bdi>
      <button
        type="button"
        onClick={() => void copy()}
        aria-label={t("copy", { code })}
        title={t("copy", { code })}
        className="relative z-10 flex size-8 items-center justify-center rounded-md text-soft-foreground transition-colors duration-200 hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
      >
        <Copy className="size-3.5" aria-hidden />
      </button>
    </span>
  );
}

/** "3 من 50" with a thin bar, or "3 استخدام · بلا حد" (owner's design). Counts only, never money. */
export function CouponUses({ coupon }: { coupon: Coupon }) {
  const t = useTranslations("Coupons");
  const used = coupon.uses_count ?? 0;
  const max = coupon.max_uses;
  if (!max) return <span className="text-sm tabular-nums">{t("usesUnlimited", { used: formatCount(used) })}</span>;
  const share = Math.min(1, used / max);
  return (
    <span className="grid w-28 gap-1.5">
      <span className="text-sm tabular-nums">{t("uses", { used: formatCount(used), max: formatCount(max) })}</span>
      <span
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={used}
        aria-label={t("column.uses")}
        className="h-1 overflow-hidden rounded-full bg-tab-count"
      >
        {/* Width from data, not a colour: the share of the uses already taken. */}
        <span className={cn("block h-full rounded-full", share >= 1 ? "bg-amber" : "bg-primary")} style={{ width: `${share * 100}%` }} />
      </span>
    </span>
  );
}

/**
 * "منتهي" (its end date passed, gray) or "بيبدأ {date}" (its start is still ahead, blue), from the
 * coupon's own dates and the moment the page was made. Only a hint: the server decides if a code works.
 */
export function CouponTimingBadge({ coupon, now }: { coupon: Coupon; now: string }) {
  const t = useTranslations("Coupons");
  const timing = couponTiming(coupon, now);
  if (timing === "ended") return <Badge tone="neutral">{t("ended")}</Badge>;
  if (timing === "upcoming" && coupon.starts_at) return <Badge tone="info">{t("startsOn", { date: formatDate(coupon.starts_at) })}</Badge>;
  return null;
}

/**
 * Turn a coupon on or off straight from its row (PATCH is_active). The switch moves at once; if the
 * server refuses, it moves back and the server's message shows in a toast.
 */
export function CouponActiveSwitch({ coupon }: { coupon: Coupon }) {
  const t = useTranslations("Coupons");
  const router = useRouter();
  const toast = useToast();
  const save = useSaveCoupon(coupon.id);
  const [, startRefresh] = useTransition();
  const saved = coupon.is_active ?? false;
  const [active, setActive] = useState(saved);
  const [source, setSource] = useState(saved);
  if (source !== saved) {
    setSource(saved);
    setActive(saved);
  }

  function toggle(next: boolean) {
    setActive(next);
    save.mutate(
      { is_active: next },
      {
        onSuccess: () => {
          toast.show({ kind: "success", text: next ? t("status.started", { code: coupon.code ?? "" }) : t("status.stopped", { code: coupon.code ?? "" }) });
          startRefresh(() => router.refresh());
        },
        onError: (failure) => {
          setActive(!next);
          const apiError = failure instanceof ApiError ? failure : new ApiError(0, null);
          toast.show({ kind: "error", text: apiError.message || t("status.error") });
          if (apiError.status === 401 || apiError.status === 404) startRefresh(() => router.refresh());
        },
      },
    );
  }

  return (
    <label className="relative z-10 inline-flex cursor-pointer items-center gap-2 text-sm">
      <Switch checked={active} disabled={save.isPending} onCheckedChange={toggle} aria-label={t("status.switch", { code: coupon.code ?? "" })} />
      <span className={active ? "font-medium text-success" : "text-soft-foreground"}>{active ? t("active") : t("inactive")}</span>
    </label>
  );
}
