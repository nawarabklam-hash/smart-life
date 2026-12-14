"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { Ban, Check, Ellipsis, X } from "lucide-react";
import { ActionDialog, ReasonDialog, type SetFieldError } from "@/components/admin/ActionDialog";
import { useToast } from "@/components/admin/Toast";
import { Button } from "@/components/admin/ui/button";
import { Dialog } from "@/components/admin/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/admin/ui/popover";
import { clientFetch } from "@/lib/api/client";
import { isApiError } from "@/lib/api/errors";
import type { components } from "@/lib/api/schema";
import { cn } from "@/lib/utils";

type TraderStatus = components["schemas"]["TraderStatus"];
type Action = "approve" | "reject" | "suspend";

/**
 * A trader's decision from a list row (owner's design, SRS §4.3), used by the customers and the
 * traders lists: a pending trader gets "قبول" / "رفض", an approved one a "⋯" menu with "إيقاف".
 * Approve asks first; reject and suspend need a reason (the trader sees it). Calls
 * POST /admin/traders/{id}/{approve|reject|suspend} (`id` is the account's id) through the admin BFF,
 * then a toast and a refresh; a 409 (someone decided first) shows the server's message and refreshes.
 * Only for an admin with traders.manage: the caller decides. Clicks never reach the row's own link.
 */
export function TraderRowActions({
  id,
  name,
  status,
  className,
}: {
  id: number;
  name: string;
  status: TraderStatus | null | undefined;
  className?: string;
}) {
  const t = useTranslations("TraderRow");
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState<Action | null>(null);
  const [error, setError] = useState<string>();
  const [refreshing, startRefresh] = useTransition();
  const decide = useMutation({
    mutationFn: ({ action, reason }: { action: Action; reason?: string }) =>
      clientFetch<unknown>({ bff: "/api/admin", path: `/traders/${id}/${action}`, method: "POST", body: reason === undefined ? undefined : { reason } }),
  });
  const busy = decide.isPending || refreshing;

  if (status !== "pending" && status !== "approved") return null;

  function openDialog(action: Action) {
    setError(undefined);
    setOpen(action);
  }

  function run(action: Action, reason?: string, setFieldError?: SetFieldError) {
    decide.mutate(
      { action, reason },
      {
        onSuccess: () => {
          toast.show({ kind: "success", text: t(`done.${action}`, { name }) });
          startRefresh(() => {
            setOpen(null);
            router.refresh();
          });
        },
        onError: (cause) => {
          if (isApiError(cause)) {
            const message = cause.fieldErrors.reason?.[0];
            if (message && setFieldError?.("reason", message)) return;
            setError(cause.message || t("error"));
            if (cause.status === 409) startRefresh(() => router.refresh());
            return;
          }
          setError(t("error"));
        },
      },
    );
  }

  const small = "h-8 gap-1 rounded-lg bg-card px-2.5 text-[0.8125rem] font-semibold";

  return (
    // Clicks here (and in the dialogs, through React's tree) stay here: the row is a link.
    <span className={cn("flex items-center gap-1.5", className)} onClick={(event) => event.stopPropagation()}>
      {status === "pending" ? (
        <>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className={cn(small, "border-success/40 text-success hover:bg-success-soft hover:text-success")}
            onClick={() => openDialog("approve")}
          >
            <Check className="size-3.5" aria-hidden />
            {t("approve")}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className={cn(small, "border-danger/40 text-danger hover:bg-danger-soft hover:text-danger")}
            onClick={() => openDialog("reject")}
          >
            <X className="size-3.5" aria-hidden />
            {t("reject")}
          </Button>
        </>
      ) : (
        <Popover>
          <PopoverTrigger
            render={<Button type="button" variant="ghost" size="icon" className="size-8 rounded-lg" aria-label={t("more", { name })} />}
          >
            <Ellipsis className="size-4.5" aria-hidden />
          </PopoverTrigger>
          <PopoverContent align="end" className="w-44 gap-0 p-1">
            <button
              type="button"
              onClick={() => openDialog("suspend")}
              className="flex h-9 w-full items-center gap-2 rounded-md px-2.5 text-sm font-medium text-danger hover:bg-danger-soft focus-visible:bg-danger-soft focus-visible:outline-none"
            >
              <Ban className="size-4" aria-hidden />
              {t("suspend")}
            </button>
          </PopoverContent>
        </Popover>
      )}

      <Dialog open={open !== null} onOpenChange={(next) => !next && !busy && setOpen(null)}>
        {open === "approve" ? (
          <ActionDialog
            title={t("approveTitle", { name })}
            description={t("approveText")}
            submitLabel={t("approve")}
            busy={busy}
            error={error}
            onSubmit={() => run("approve")}
          />
        ) : null}
        {open === "reject" || open === "suspend" ? (
          <ReasonDialog
            title={t(`${open}Title`, { name })}
            description={t(`${open}Text`)}
            label={t("reason")}
            submitLabel={t(open)}
            destructive
            busy={busy}
            error={error}
            onSubmit={(reason, setFieldError) => run(open, reason, setFieldError)}
          />
        ) : null}
      </Dialog>
    </span>
  );
}
