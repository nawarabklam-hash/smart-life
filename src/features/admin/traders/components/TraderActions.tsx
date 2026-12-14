"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Ban, CircleCheck, RotateCcw, ShieldCheck, X } from "lucide-react";
import { ActionDialog, ReasonDialog, type SetFieldError } from "@/components/admin/ActionDialog";
import { Button } from "@/components/admin/ui/button";
import { Dialog } from "@/components/admin/ui/dialog";
import { isApiError } from "@/lib/api/errors";
import { cn } from "@/lib/utils";
import { useTraderAction } from "../hooks";
import { actionsFor, needsReason, type TraderAction, type TraderStatus } from "../schemas";

const icons = { approve: ShieldCheck, reject: X, suspend: Ban, reactivate: RotateCcw } satisfies Record<TraderAction, unknown>;

/**
 * The transitions the trader's status allows (SRS §4.3, §6.8): approve or reject a request, suspend
 * an approved trader, reactivate a suspended one. Reject and suspend need a reason the trader sees.
 * A rejected trader has no action here: they apply again from their account. After a success, or a
 * 409 (the status changed meanwhile), the page reloads its data from the server.
 */
export function TraderActions({ id, shop, status }: { id: number; shop: string; status: TraderStatus }) {
  const t = useTranslations("Traders");
  const router = useRouter();
  const mutation = useTraderAction(id);
  const [open, setOpen] = useState<TraderAction | null>(null);
  // Bumped on every open: the dialog remounts, so it never keeps a reason or an error from before.
  const [openCount, setOpenCount] = useState(0);
  const [done, setDone] = useState<TraderAction | null>(null);
  const [error, setError] = useState<string>();
  const [refreshing, startRefresh] = useTransition();
  const busy = mutation.isPending || refreshing;
  const actions = actionsFor[status];

  if (actions.length === 0) {
    return status === "rejected" ? <p className="text-sm text-soft-foreground">{t("actions.rejectedHint")}</p> : null;
  }

  function openDialog(action: TraderAction) {
    setError(undefined);
    setDone(null);
    setOpenCount((count) => count + 1);
    setOpen(action);
  }

  function run(action: TraderAction, reason?: string, setFieldError?: SetFieldError) {
    setError(undefined);
    mutation.mutate(
      { action, reason },
      {
        onSuccess: () => {
          setOpen(null);
          setDone(action);
          startRefresh(() => router.refresh());
        },
        onError: (cause) => {
          if (isApiError(cause)) {
            const reasonMessage = cause.fieldErrors.reason?.[0];
            if (reasonMessage && setFieldError?.("reason", reasonMessage)) return;
            setError(cause.message || t("actions.error"));
            if (cause.status === 409) startRefresh(() => router.refresh());
            return;
          }
          setError(t("actions.error"));
        },
      },
    );
  }

  const state = { busy, error };

  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap gap-2">
        {actions.map((action) => {
          const Icon = icons[action];
          const negative = action === "reject" || action === "suspend";
          return (
            <Button
              key={action}
              type="button"
              variant={negative ? "outline" : "default"}
              className={cn("h-10 gap-1.5 rounded-lg px-4", negative && "border-danger-line text-destructive hover:bg-danger-soft hover:text-destructive")}
              onClick={() => openDialog(action)}
            >
              <Icon className="size-4" aria-hidden />
              {t(`actions.${action}`)}
            </Button>
          );
        })}
      </div>

      {done ? (
        <p role="status" className="flex items-center gap-1.5 text-sm font-medium text-success">
          <CircleCheck className="size-4" aria-hidden />
          {t(`done.${done}`)}
        </p>
      ) : null}

      <Dialog
        open={open !== null}
        onOpenChange={(next) => {
          if (!next && !busy) setOpen(null);
        }}
      >
        {open && needsReason(open) ? (
          <ReasonDialog
            key={openCount}
            title={t(`${open}.title`, { shop })}
            description={t(`${open}.text`)}
            label={t(`${open}.reason`)}
            submitLabel={t(`${open}.confirm`)}
            destructive
            {...state}
            onSubmit={(reason, setFieldError) => run(open, reason, setFieldError)}
          />
        ) : null}
        {open && !needsReason(open) ? (
          <ActionDialog
            key={openCount}
            title={t(`${open}.title`, { shop })}
            description={t(`${open}.text`)}
            submitLabel={t(`${open}.confirm`)}
            {...state}
            onSubmit={() => run(open)}
          />
        ) : null}
      </Dialog>
    </div>
  );
}
