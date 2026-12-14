"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { LoaderCircle, Trash2 } from "lucide-react";
import { Button } from "@/components/admin/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/admin/ui/dialog";
import { ApiError } from "@/lib/api/errors";
import { useDeleteOptionType } from "../hooks";

/**
 * Deletes an option type no product uses, with its values (owner only, SRS §6.1). One in use answers
 * 409 IN_USE: the server's message stays in the dialog. After a delete the list opens.
 */
export function DeleteOptionType({ id, name }: { id: number; name: string }) {
  const t = useTranslations("OptionTypes.delete");
  const router = useRouter();
  const remove = useDeleteOptionType(id);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const [leaving, startLeaving] = useTransition();
  const busy = remove.isPending || leaving;

  function confirm() {
    setError(undefined);
    remove.mutate(undefined, {
      onSuccess: () => startLeaving(() => router.push("/admin/option-types")),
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
      <DialogTrigger render={<Button variant="outline" className="h-10 gap-1.5 rounded-lg px-3 border-danger-line text-destructive hover:bg-danger-soft hover:text-destructive" />}>
        <Trash2 className="size-4" aria-hidden />
        {t("button")}
      </DialogTrigger>
      <DialogContent className="gap-5 sm:max-w-md" showCloseButton={false}>
        <DialogHeader>
          <DialogTitle className="text-lg/7 font-semibold">{t("title", { name })}</DialogTitle>
          <DialogDescription className="text-sm/6 text-soft-foreground">{t("typeText")}</DialogDescription>
        </DialogHeader>
        {error ? (
          <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2.5 text-sm/6 text-destructive">
            {error}
          </p>
        ) : null}
        <DialogFooter>
          <DialogClose render={<Button type="button" variant="outline" className="h-11 rounded-lg px-4" disabled={busy} />}>
            {t("back")}
          </DialogClose>
          <Button
            type="button"
            variant="destructive"
            className="h-11 rounded-lg bg-destructive px-4 text-primary-foreground hover:bg-destructive/90"
            disabled={busy}
            onClick={confirm}
          >
            {busy ? <LoaderCircle className="size-4.5 animate-spin" aria-hidden /> : null}
            {busy ? t("deleting") : t("confirm")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
