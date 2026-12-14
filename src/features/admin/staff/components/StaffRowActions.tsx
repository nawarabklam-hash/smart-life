"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { History, Send } from "lucide-react";
import { ActionDialog } from "@/components/admin/ActionDialog";
import { useToast } from "@/components/admin/Toast";
import { buttonVariants, Button } from "@/components/admin/ui/button";
import { Dialog } from "@/components/admin/ui/dialog";
import { auditHref } from "@/features/admin/audit/schemas";
import { isApiError } from "@/lib/api/errors";
import { cn } from "@/lib/utils";
import { useStaffAction } from "../hooks";
import type { StaffState } from "../schemas";

/** After "resend", the button rests this long, so one click does not send a pile of emails. */
const RESEND_PAUSE_MS = 60_000;

const outline = "h-9 rounded-lg px-3";

/**
 * A staff row's actions by state (owner's design):
 * - waiting invite: send it again (rests 60 seconds after), or disable the account;
 * - active: its activity in the audit log, and disable (with a confirm: its sessions end at once);
 * - disabled: its activity, and enable.
 */
export function StaffRowActions({ id, name, state }: { id: number; name: string; state: StaffState }) {
  const t = useTranslations("Staff");
  const router = useRouter();
  const toast = useToast();
  const action = useStaffAction(id);
  const [refreshing, startRefresh] = useTransition();
  const [confirm, setConfirm] = useState<"disable" | "enable" | null>(null);
  const [error, setError] = useState<string>();
  const [resting, setResting] = useState(false);
  const busy = action.isPending || refreshing;

  useEffect(() => {
    if (!resting) return;
    const timer = setTimeout(() => setResting(false), RESEND_PAUSE_MS);
    return () => clearTimeout(timer);
  }, [resting]);

  function failed(cause: unknown) {
    const text = isApiError(cause) && cause.message ? cause.message : t("actions.error");
    if (isApiError(cause) && cause.status === 409) startRefresh(() => router.refresh());
    return text;
  }

  function resend() {
    action.mutate("resend", {
      onSuccess: () => {
        setResting(true);
        toast.show({ kind: "success", text: t("done.resend") });
      },
      onError: (cause) => toast.show({ kind: "error", text: failed(cause) }),
    });
  }

  function run(kind: "disable" | "enable") {
    setError(undefined);
    action.mutate(kind, {
      onSuccess: () => {
        setConfirm(null);
        toast.show({ kind: "success", text: t(`done.${kind}`) });
        startRefresh(() => router.refresh());
      },
      onError: (cause) => setError(failed(cause)),
    });
  }

  const ask = (kind: "disable" | "enable") => {
    setError(undefined);
    setConfirm(kind);
  };

  const activity = (
    <Link href={auditHref({ actor: id })} className={cn(buttonVariants({ variant: "outline" }), outline, "gap-1.5")}>
      <History className="size-4" aria-hidden />
      {t("actions.activity")}
    </Link>
  );

  return (
    <div className="flex flex-wrap items-center gap-2">
      {state === "pending" ? (
        <Button type="button" variant="outline" className={cn(outline, "gap-1.5")} disabled={busy || resting} onClick={resend}>
          <Send className="size-4" aria-hidden />
          {resting ? t("actions.resent") : t("actions.resend")}
        </Button>
      ) : (
        activity
      )}
      {state === "disabled" ? (
        <Button type="button" variant="outline" className={outline} disabled={busy} onClick={() => ask("enable")}>
          {t("actions.enable")}
        </Button>
      ) : (
        <Button
          type="button"
          variant="outline"
          className={cn(outline, "border-danger-line text-danger hover:bg-danger-soft hover:text-danger")}
          disabled={busy}
          onClick={() => ask("disable")}
        >
          {t("actions.disable")}
        </Button>
      )}

      <Dialog
        open={confirm !== null}
        onOpenChange={(next) => {
          if (!next && !busy) setConfirm(null);
        }}
      >
        {confirm ? (
          <ActionDialog
            title={t(`${confirm}.title`, { name })}
            description={t(`${confirm}.text`)}
            submitLabel={t(`${confirm}.confirm`)}
            destructive={confirm === "disable"}
            busy={busy}
            error={error}
            onSubmit={() => run(confirm)}
          />
        ) : null}
      </Dialog>
    </div>
  );
}
