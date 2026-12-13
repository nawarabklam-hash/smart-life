"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { MoveLeft } from "lucide-react";
import { useToast } from "@/components/admin/Toast";
import { Button } from "@/components/admin/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/admin/ui/dialog";
import { ApiError } from "@/lib/api/errors";
import { useOrderAction } from "../hooks";
import type { AdminOrderListItem, AdvanceTarget } from "../schemas";

const advanceTargets = ["PREPARING", "OUT_FOR_DELIVERY", "DELIVERED"] as const satisfies readonly AdvanceTarget[];
const isAdvanceTarget = (status: string): status is AdvanceTarget => (advanceTargets as readonly string[]).includes(status);

type StepOrder = Pick<AdminOrderListItem, "id" | "number" | "available_actions" | "advance_to">;

/**
 * The order's next step from the list (REQ8): shown only when the server lists `advance`, and it moves
 * the order to `advance_to[0]`, the very next status, so no step is skipped and no `confirm` is sent.
 * It asks first. After success the list is refreshed from the server; any error shows the server's
 * message (a 409 means someone changed the order first) and refreshes too, so the row is never stale.
 */
export function NextStepButton({ order, className }: { order: StepOrder; className?: string }) {
  const t = useTranslations("Orders.next");
  const tStatus = useTranslations("Orders.status");
  const tActions = useTranslations("Order.actions");
  const router = useRouter();
  const toast = useToast();
  const action = useOrderAction(order.id);
  const [open, setOpen] = useState(false);
  const [refreshing, startRefresh] = useTransition();

  const to = order.available_actions.includes("advance") ? order.advance_to[0] : undefined;
  if (!to || !isAdvanceTarget(to)) return null;
  const target = to;
  const busy = action.isPending || refreshing;

  function submit() {
    action.mutate(
      { type: "advance", to: target, confirm: false },
      {
        onSuccess: () => {
          toast.show({ kind: "success", text: t("done", { number: order.number, status: tStatus(target) }) });
          startRefresh(() => {
            setOpen(false);
            router.refresh();
          });
        },
        onError: (error) => {
          const message = error instanceof ApiError && error.message ? error.message : tActions("error");
          toast.show({ kind: "error", text: message });
          startRefresh(() => {
            setOpen(false);
            router.refresh();
          });
        },
      },
    );
  }

  return (
    // The row opens the order on click; clicks here (and in the dialog, through React's tree) stay here.
    <span className={className} onClick={(event) => event.stopPropagation()}>
      <Dialog open={open} onOpenChange={(next) => !busy && setOpen(next)}>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-9 gap-1.5 rounded-lg bg-card px-3 text-[0.8125rem] font-semibold text-primary"
          onClick={() => setOpen(true)}
          aria-label={t("label", { number: order.number, status: tStatus(target) })}
        >
          {t(`verb.${target}`)}
          <MoveLeft className="size-4" aria-hidden />
        </Button>
        <DialogContent className="gap-5 sm:max-w-md" showCloseButton={false}>
          <DialogHeader>
            <DialogTitle className="text-lg/7 font-semibold">{t("title", { number: order.number, status: tStatus(target) })}</DialogTitle>
            <DialogDescription className="text-sm/6 text-soft-foreground">{t("text")}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" className="h-11 rounded-lg px-4" disabled={busy} />}>
              {tActions("back")}
            </DialogClose>
            <Button type="button" className="h-11 rounded-lg px-4" loading={busy} onClick={submit}>
              {t(`verb.${target}`)}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </span>
  );
}
