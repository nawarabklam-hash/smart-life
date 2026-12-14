"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { ShieldCheck } from "lucide-react";
import { ActionDialog } from "@/components/admin/ActionDialog";
import { useToast } from "@/components/admin/Toast";
import { Button } from "@/components/admin/ui/button";
import { Dialog } from "@/components/admin/ui/dialog";
import { isApiError } from "@/lib/api/errors";
import { useUnmarkFraud } from "../hooks";

/**
 * Takes the fraud mark off an order marked by mistake (REQ9): POST /admin/orders/{id}/unmark-fraud,
 * owner only (the caller shows it only when `available_actions` has `unmark_fraud`). It asks first;
 * a blocked customer stays blocked (that has its own button on the customer page).
 * A 409 (no longer marked) shows the server's message and refreshes.
 */
export function UnmarkFraudButton({ orderId }: { orderId: number }) {
  const t = useTranslations("Order.statusCard");
  const router = useRouter();
  const toast = useToast();
  const unmark = useUnmarkFraud(orderId);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string>();
  const [refreshing, startRefresh] = useTransition();
  const busy = unmark.isPending || refreshing;

  return (
    <Dialog open={open} onOpenChange={(next) => !busy && setOpen(next)}>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="h-9 gap-1.5 rounded-lg bg-card px-3"
        onClick={() => {
          setError(undefined);
          setOpen(true);
        }}
      >
        <ShieldCheck className="size-4" aria-hidden />
        {t("unmark")}
      </Button>
      {open ? (
        <ActionDialog
          title={t("unmarkTitle")}
          description={t("unmarkText")}
          submitLabel={t("unmark")}
          busy={busy}
          error={error}
          onSubmit={() =>
            unmark.mutate(undefined, {
              onSuccess: () => {
                toast.show({ kind: "success", text: t("unmarked") });
                startRefresh(() => {
                  setOpen(false);
                  router.refresh();
                });
              },
              onError: (cause) => {
                setError(isApiError(cause) && cause.message ? cause.message : t("error"));
                if (isApiError(cause) && cause.status === 409) startRefresh(() => router.refresh());
              },
            })
          }
        />
      ) : null}
    </Dialog>
  );
}
