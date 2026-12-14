"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Check, X } from "lucide-react";
import { ActionDialog, ReasonDialog } from "@/components/admin/ActionDialog";
import { useToast } from "@/components/admin/Toast";
import { Button } from "@/components/admin/ui/button";
import { Dialog } from "@/components/admin/ui/dialog";
import { isApiError } from "@/lib/api/errors";
import { cn } from "@/lib/utils";
import { useDecideTrader } from "../hooks";
import type { AdminCustomerListItem } from "../schemas";

type Customer = Pick<AdminCustomerListItem, "id" | "name" | "type" | "trader_status">;

/**
 * Approve or reject a trader waiting for approval, from the customers list (owner's design, SRS §4.3).
 * Only for a pending trader and an admin with traders.manage (the caller decides). Both ask first;
 * reject needs a reason. After success a toast shows and the list is refreshed from the server; a 409
 * (someone decided first) shows the server's message and refreshes too.
 */
export function TraderDecision({ customer, className }: { customer: Customer; className?: string }) {
  const t = useTranslations("Customers.decide");
  const router = useRouter();
  const toast = useToast();
  const decide = useDecideTrader(customer.id);
  const [open, setOpen] = useState<"approve" | "reject" | null>(null);
  const [error, setError] = useState<string>();
  const [refreshing, startRefresh] = useTransition();
  const busy = decide.isPending || refreshing;

  if (customer.type !== "trader" || customer.trader_status !== "pending") return null;

  function done(text: string) {
    toast.show({ kind: "success", text });
    startRefresh(() => {
      setOpen(null);
      router.refresh();
    });
  }

  function failed(cause: unknown, setFieldError?: (field: string, message: string) => boolean) {
    if (isApiError(cause)) {
      const message = cause.fieldErrors.reason?.[0];
      if (message && setFieldError?.("reason", message)) return;
      setError(cause.message || t("error"));
      if (cause.status === 409) startRefresh(() => router.refresh());
      return;
    }
    setError(t("error"));
  }

  function openDialog(name: "approve" | "reject") {
    setError(undefined);
    setOpen(name);
  }

  const small = "h-8 gap-1 rounded-lg bg-card px-2.5 text-[0.8125rem] font-semibold";

  return (
    // The row opens the customer on click; clicks here (and in the dialogs, through React's tree) stay here.
    <span className={cn("flex items-center gap-1.5", className)} onClick={(event) => event.stopPropagation()}>
      <Button type="button" variant="outline" size="sm" className={cn(small, "border-success/40 text-success hover:bg-success-soft hover:text-success")} onClick={() => openDialog("approve")}>
        <Check className="size-3.5" aria-hidden />
        {t("approve")}
      </Button>
      <Button type="button" variant="outline" size="sm" className={cn(small, "border-danger/40 text-danger hover:bg-danger-soft hover:text-danger")} onClick={() => openDialog("reject")}>
        <X className="size-3.5" aria-hidden />
        {t("reject")}
      </Button>

      <Dialog open={open !== null} onOpenChange={(next) => !next && !busy && setOpen(null)}>
        {open === "approve" ? (
          <ActionDialog
            title={t("approveTitle", { name: customer.name })}
            description={t("approveText")}
            submitLabel={t("approve")}
            busy={busy}
            error={error}
            onSubmit={() =>
              decide.mutate({ approve: true }, { onSuccess: () => done(t("approved", { name: customer.name })), onError: (cause) => failed(cause) })
            }
          />
        ) : null}
        {open === "reject" ? (
          <ReasonDialog
            title={t("rejectTitle", { name: customer.name })}
            description={t("rejectText")}
            label={t("reason")}
            submitLabel={t("reject")}
            destructive
            busy={busy}
            error={error}
            onSubmit={(reason, setFieldError) =>
              decide.mutate(
                { approve: false, reason },
                { onSuccess: () => done(t("rejected", { name: customer.name })), onError: (cause) => failed(cause, setFieldError) },
              )
            }
          />
        ) : null}
      </Dialog>
    </span>
  );
}
