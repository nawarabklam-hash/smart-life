"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { CirclePause, CirclePlay, LoaderCircle } from "lucide-react";
import { Button } from "@/components/admin/ui/button";
import { ApiError } from "@/lib/api/errors";
import { useSaveCoupon } from "../hooks";

/**
 * Stop or turn on a coupon (SRS §5.3 "status", PATCH is_active). Stopping only refuses new uses:
 * orders that already used it keep their discount. Allowed after the coupon was used, unlike delete.
 */
export function CouponStatusToggle({ id, active }: { id: number; active: boolean }) {
  const t = useTranslations("Coupons.status");
  const router = useRouter();
  const save = useSaveCoupon(id);
  const [error, setError] = useState<string | undefined>();
  const [refreshing, startRefresh] = useTransition();
  const busy = save.isPending || refreshing;

  function toggle() {
    setError(undefined);
    save.mutate(
      { is_active: !active },
      {
        onSuccess: () => startRefresh(() => router.refresh()),
        onError: (failure) => {
          const apiError = failure instanceof ApiError ? failure : new ApiError(0, null);
          setError(apiError.message || t("error"));
          if (apiError.status === 401 || apiError.status === 404) startRefresh(() => router.refresh());
        },
      },
    );
  }

  const Icon = busy ? LoaderCircle : active ? CirclePause : CirclePlay;

  return (
    <div className="grid gap-1">
      <Button variant="outline" className="h-10 gap-1.5 rounded-lg px-3" disabled={busy} onClick={toggle}>
        <Icon className={busy ? "size-4 animate-spin" : "size-4"} aria-hidden />
        {active ? t("stop") : t("start")}
      </Button>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
