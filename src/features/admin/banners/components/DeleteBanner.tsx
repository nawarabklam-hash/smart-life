"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Trash2 } from "lucide-react";
import { ActionDialog } from "@/components/admin/ActionDialog";
import { Button } from "@/components/admin/ui/button";
import { Dialog, DialogTrigger } from "@/components/admin/ui/dialog";
import { ApiError } from "@/lib/api/errors";
import { useDeleteBanner } from "../hooks";
import { bannersHref } from "../schemas";

/**
 * Deletes a banner after a confirm, then opens the list (from its page) or refreshes it (from the
 * list's ⋯ menu, which opens the dialog itself: `open` / `onOpenChange`, no button). To hide a banner
 * for a while, turn it off instead.
 */
export function DeleteBanner({
  id,
  open: controlledOpen,
  onOpenChange,
}: {
  id: number;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const t = useTranslations("Banners.delete");
  const router = useRouter();
  const remove = useDeleteBanner(id);
  const [ownOpen, setOwnOpen] = useState(false);
  const fromList = controlledOpen !== undefined;
  const open = fromList ? controlledOpen : ownOpen;
  const setOpen = (next: boolean) => (fromList ? onOpenChange?.(next) : setOwnOpen(next));
  const [error, setError] = useState<string | undefined>();
  const [leaving, startLeaving] = useTransition();
  const busy = remove.isPending || leaving;

  function confirm() {
    setError(undefined);
    remove.mutate(undefined, {
      onSuccess: () =>
        startLeaving(() => {
          if (fromList) {
            setOpen(false);
            router.refresh();
          } else router.push(bannersHref);
        }),
      onError: (failure) => {
        const apiError = failure instanceof ApiError ? failure : new ApiError(0, null);
        setError(apiError.message || t("error"));
        if (apiError.status === 401 || apiError.status === 404) startLeaving(() => router.refresh());
      },
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (busy) return;
        setOpen(next);
        if (next) setError(undefined);
      }}
    >
      {fromList ? null : (
        <DialogTrigger render={<Button variant="outline" className="h-10 gap-1.5 rounded-lg px-3 border-danger-line text-destructive hover:bg-danger-soft hover:text-destructive" />}>
          <Trash2 className="size-4" aria-hidden />
          {t("button")}
        </DialogTrigger>
      )}
      <ActionDialog
        title={t("title")}
        description={t("text")}
        submitLabel={t("confirm")}
        destructive
        busy={busy}
        error={error}
        onSubmit={confirm}
      />
    </Dialog>
  );
}
