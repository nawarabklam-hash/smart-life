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
import { useDeleteCoupon } from "../hooks";

/**
 * Deletes a coupon that was never used, after a confirmation that names it. A used one answers
 * 409 IN_USE: the server's message says to turn it off instead, and it stays in the dialog.
 * On the coupon's page the list opens after a delete; in the list (`compact`, an icon button)
 * the list is refreshed.
 */
export function DeleteCoupon({ id, code, compact = false }: { id: number; code: string; compact?: boolean }) {
  const t = useTranslations("Coupons.delete");
  const router = useRouter();
  const remove = useDeleteCoupon(id);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const [leaving, startLeaving] = useTransition();
  const busy = remove.isPending || leaving;

  function confirm() {
    setError(undefined);
    remove.mutate(undefined, {
      onSuccess: () =>
        startLeaving(() => {
          if (!compact) {
            router.push("/admin/coupons");
            return;
          }
          setOpen(false);
          router.refresh();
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
      {compact ? (
        <DialogTrigger
          render={
            <Button
              variant="ghost"
              size="icon"
              className="size-10 rounded-lg text-destructive hover:bg-destructive/10 hover:text-destructive"
              aria-label={t("buttonFor", { code })}
            />
          }
        >
          <Trash2 className="size-4.5" aria-hidden />
        </DialogTrigger>
      ) : (
        <DialogTrigger render={<Button variant="outline" className="h-10 gap-1.5 rounded-lg px-3 text-destructive hover:text-destructive" />}>
          <Trash2 className="size-4" aria-hidden />
          {t("button")}
        </DialogTrigger>
      )}
      <DialogContent className="gap-5 sm:max-w-md" showCloseButton={false}>
        <DialogHeader>
          <DialogTitle className="text-lg/7 font-semibold">{t("title", { code })}</DialogTitle>
          <DialogDescription className="text-sm/6 text-soft-foreground">{t("text")}</DialogDescription>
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
