"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Ban, ShieldAlert } from "lucide-react";
import { ReasonDialog } from "@/components/admin/ActionDialog";
import { OrderStatusBadge } from "@/components/admin/OrderStatusBadge";
import { useToast } from "@/components/admin/Toast";
import { Button } from "@/components/admin/ui/button";
import { Dialog } from "@/components/admin/ui/dialog";
import { isApiError } from "@/lib/api/errors";
import { useBlockOrderCustomer } from "../hooks";
import { UnmarkFraudButton } from "./UnmarkFraudButton";
import type { OrderStatus } from "../schemas";

/**
 * A cancelled order's one status card (owner's design): the status and the fraud mark on the first
 * line, who cancelled it and when, then the full reason. "Block the customer" shows only when the
 * server lists `block_customer` (owner, account not blocked yet); it blocks the order's account
 * (POST /admin/customers/{user_id}/block, reason required, SRS §4.4) and refreshes the page.
 */
export function OrderStatusCard({
  status,
  isFraud,
  cancelledLine,
  fraudLine,
  reason,
  userId,
  canBlock,
  canUnmark,
  orderId,
}: {
  status: OrderStatus;
  isFraud: boolean;
  /** "ألغاه {name} · {date}", worded on the server. */
  cancelledLine: string;
  /** Why the order is marked: the fraud option chosen at cancel (the only way to set it), worded on the server. */
  fraudLine?: string;
  reason: string | null | undefined;
  userId: number;
  canBlock: boolean;
  /** `available_actions` has `unmark_fraud` (owner, marked order). */
  canUnmark: boolean;
  orderId: number;
}) {
  const t = useTranslations("Order.statusCard");
  const router = useRouter();
  const toast = useToast();
  const block = useBlockOrderCustomer(userId);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string>();
  const [refreshing, startRefresh] = useTransition();
  const busy = block.isPending || refreshing;

  return (
    <div className="space-y-3 rounded-xl border border-danger-line bg-card p-4">
      <p className="flex flex-wrap items-center gap-2">
        <OrderStatusBadge status={status} />
        {isFraud ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-danger-soft px-2.5 py-[3px] text-xs/[1.4] font-semibold text-danger">
            <ShieldAlert className="size-3.5" aria-hidden />
            {t("fraud")}
          </span>
        ) : null}
      </p>
      <div className="space-y-0.5 text-[0.8125rem] text-soft-foreground">
        <p>{cancelledLine}</p>
        {reason ? <p className="whitespace-pre-line">{t("reason", { reason })}</p> : null}
        {isFraud && fraudLine ? <p className="text-danger">{fraudLine}</p> : null}
      </div>

      {canUnmark || canBlock ? (
        <div className="flex flex-wrap gap-2">
          {canUnmark ? <UnmarkFraudButton orderId={orderId} /> : null}
          {canBlock ? (
            <Dialog open={open} onOpenChange={(next) => !busy && setOpen(next)}>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-9 gap-1.5 rounded-lg border-danger/40 bg-card px-3 text-danger hover:bg-danger-soft hover:text-danger"
                onClick={() => {
                  setError(undefined);
                  setOpen(true);
                }}
              >
                <Ban className="size-4" aria-hidden />
                {t("block")}
              </Button>
              {open ? (
                <ReasonDialog
                  title={t("blockTitle")}
                  description={t("blockText")}
                  label={t("blockReason")}
                  submitLabel={t("block")}
                  destructive
                  busy={busy}
                  error={error}
                  onSubmit={(value, setFieldError) =>
                    block.mutate(value, {
                      onSuccess: () => {
                        toast.show({ kind: "success", text: t("blocked") });
                        startRefresh(() => {
                          setOpen(false);
                          router.refresh();
                        });
                      },
                      onError: (cause) => {
                        if (isApiError(cause)) {
                          const message = cause.fieldErrors.reason?.[0];
                          if (message && setFieldError("reason", message)) return;
                          setError(cause.message || t("error"));
                          if (cause.status === 409) startRefresh(() => router.refresh());
                          return;
                        }
                        setError(t("error"));
                      },
                    })
                  }
                />
              ) : null}
            </Dialog>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
