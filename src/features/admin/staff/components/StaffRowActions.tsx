"use client";

import { useEffect, useLayoutEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Copy, History, Pencil, Send } from "lucide-react";
import { ActionDialog } from "@/components/admin/ActionDialog";
import { useToast } from "@/components/admin/Toast";
import { buttonVariants, Button } from "@/components/admin/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/admin/ui/dialog";
import { Input } from "@/components/admin/ui/input";
import { auditHref } from "@/features/admin/audit/schemas";
import { isApiError } from "@/lib/api/errors";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useCancelInvite, useEditInvite, useInviteLink, useStaffAction } from "../hooks";
import type { StaffState } from "../schemas";
import { StaffFormDialog } from "./AddStaffButton";

/** After "resend", the button rests this long, so one click does not send a pile of emails. */
const RESEND_PAUSE_MS = 60_000;

const outline = "h-9 rounded-lg px-3";

/**
 * A staff row's actions by state (owner's design):
 * - waiting invite: send it again (rests 60 seconds after), copy a fresh link, correct the name or
 *   email, or cancel it (REQ13 19, 20, 22);
 * - active: its activity in the audit log, and disable (with a confirm: its sessions end at once);
 * - disabled: its activity, and enable.
 */
export function StaffRowActions({ id, name, email, state }: { id: number; name: string; email: string; state: StaffState }) {
  const t = useTranslations("Staff");
  const router = useRouter();
  const toast = useToast();
  const action = useStaffAction(id);
  const edit = useEditInvite(id);
  const cancel = useCancelInvite(id);
  const link = useInviteLink(id);
  const [refreshing, startRefresh] = useTransition();
  const [confirm, setConfirm] = useState<"disable" | "enable" | "cancel" | null>(null);
  const [editing, setEditing] = useState(false);
  // Shown only when the browser refused to copy; never kept anywhere else.
  const [manualLink, setManualLink] = useState<string | null>(null);
  // A page that was left stays in memory: the link must not wait there.
  useLayoutEffect(() => () => setManualLink(null), []);
  const [error, setError] = useState<string>();
  const [resting, setResting] = useState(false);
  const busy = action.isPending || edit.isPending || cancel.isPending || link.isPending || refreshing;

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

  function copyLink() {
    link.mutate(undefined, {
      onSuccess: async ({ url, expires_at }) => {
        link.reset(); // the answer holds the link
        startRefresh(() => router.refresh()); // the invite's dates changed
        try {
          await navigator.clipboard.writeText(url);
          toast.show({ kind: "success", text: t("done.copied", { date: formatDateTime(expires_at) }) });
        } catch {
          setManualLink(url);
        }
      },
      onError: (cause) => toast.show({ kind: "error", text: failed(cause) }),
    });
  }

  function run(kind: "disable" | "enable" | "cancel") {
    setError(undefined);
    if (kind === "cancel") {
      cancel.mutate(undefined, {
        onSuccess: () => {
          setConfirm(null);
          toast.show({ kind: "success", text: t("done.cancel") });
          startRefresh(() => router.refresh());
        },
        onError: (cause) => setError(failed(cause)),
      });
      return;
    }
    action.mutate(kind, {
      onSuccess: () => {
        setConfirm(null);
        toast.show({ kind: "success", text: t(`done.${kind}`) });
        startRefresh(() => router.refresh());
      },
      onError: (cause) => setError(failed(cause)),
    });
  }

  const ask = (kind: "disable" | "enable" | "cancel") => {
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
        <>
          <Button type="button" variant="outline" className={cn(outline, "gap-1.5")} disabled={busy || resting} onClick={resend}>
            <Send className="size-4" aria-hidden />
            {resting ? t("actions.resent") : t("actions.resend")}
          </Button>
          <Button type="button" variant="outline" className={cn(outline, "gap-1.5")} disabled={busy} onClick={copyLink}>
            <Copy className="size-4" aria-hidden />
            {t("actions.copyLink")}
          </Button>
          <Button
            type="button"
            variant="outline"
            className={cn(outline, "gap-1.5")}
            disabled={busy}
            onClick={() => {
              setError(undefined);
              setEditing(true);
            }}
          >
            <Pencil className="size-4" aria-hidden />
            {t("actions.edit")}
          </Button>
        </>
      ) : (
        activity
      )}
      {state === "pending" ? (
        <Button
          type="button"
          variant="outline"
          className={cn(outline, "border-danger-line text-danger hover:bg-danger-soft hover:text-danger")}
          disabled={busy}
          onClick={() => ask("cancel")}
        >
          {t("actions.cancelInvite")}
        </Button>
      ) : state === "disabled" ? (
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
            destructive={confirm !== "enable"}
            busy={busy}
            error={error}
            onSubmit={() => run(confirm)}
          />
        ) : null}
      </Dialog>

      <Dialog
        open={editing}
        onOpenChange={(next) => {
          if (!next && !busy) setEditing(false);
        }}
      >
        {editing ? (
          <StaffFormDialog
            title={t("editInvite.title")}
            description={t("editInvite.text")}
            submitLabel={t("editInvite.confirm")}
            defaults={{ name, email }}
            busy={busy}
            error={error}
            onSubmit={(values, setFieldError) => {
              setError(undefined);
              edit.mutate(values, {
                onSuccess: () => {
                  setEditing(false);
                  toast.show({ kind: "success", text: t("done.edited") });
                  startRefresh(() => router.refresh());
                },
                onError: (cause) => {
                  if (isApiError(cause)) {
                    const fields = Object.entries(cause.fieldErrors);
                    const placed = fields.filter(([field, messages]) => messages[0] !== undefined && setFieldError(field, messages[0]));
                    if (fields.length > 0 && placed.length === fields.length) return;
                  }
                  setError(failed(cause));
                },
              });
            }}
          />
        ) : null}
      </Dialog>

      <Dialog open={manualLink !== null} onOpenChange={(next) => !next && setManualLink(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t("linkDialog.title")}</DialogTitle>
            <DialogDescription>{t("linkDialog.text")}</DialogDescription>
          </DialogHeader>
          <Input readOnly dir="ltr" value={manualLink ?? ""} onFocus={(event) => event.target.select()} className="h-11 font-mono text-sm" />
          <DialogFooter className="sm:justify-start">
            <Button type="button" variant="outline" className="h-11 rounded-lg px-4" onClick={() => setManualLink(null)}>
              {t("linkDialog.close")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
