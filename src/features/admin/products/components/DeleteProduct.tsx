"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Ellipsis, LoaderCircle, Trash2 } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/admin/ui/popover";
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
import { useDeleteProduct } from "../hooks";

/**
 * Deletes a product no order has, with its options and pictures (owner only, SRS §6.1). One in use answers 409 IN_USE:
 * the server's message stays in the dialog. After a delete the list opens.
 */
export function DeleteProduct({
  id,
  name,
  open: controlledOpen,
  onOpenChange,
}: {
  id: number;
  name: string;
  /** Opened from elsewhere (the page's "•••" menu): no button of its own then. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const t = useTranslations("Products.delete");
  const router = useRouter();
  const remove = useDeleteProduct(id);
  const [ownOpen, setOwnOpen] = useState(false);
  const controlled = controlledOpen !== undefined;
  const open = controlled ? controlledOpen : ownOpen;
  const setOpen = (next: boolean) => (controlled ? onOpenChange?.(next) : setOwnOpen(next));
  const [error, setError] = useState<string | undefined>();
  const [leaving, startLeaving] = useTransition();
  const busy = remove.isPending || leaving;

  function confirm() {
    setError(undefined);
    remove.mutate(undefined, {
      onSuccess: () => startLeaving(() => router.push("/admin/products")),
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
      {controlled ? null : (
        <DialogTrigger render={<Button variant="outline" className="h-10 gap-1.5 rounded-lg px-3 border-danger-line text-destructive hover:bg-danger-soft hover:text-destructive" />}>
          <Trash2 className="size-4" aria-hidden />
          {t("button")}
        </DialogTrigger>
      )}
      <DialogContent className="gap-5 sm:max-w-md" showCloseButton={false}>
        <DialogHeader>
          <DialogTitle className="text-lg/7 font-semibold">{t("title", { name })}</DialogTitle>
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

/**
 * The product page's "•••" menu. Holds "delete" (owner only, a product no order has); the delete
 * dialog lives outside the menu, so closing the menu does not close the dialog.
 */
export function ProductMoreMenu({ id, name }: { id: number; name: string }) {
  const t = useTranslations("Products.delete");
  const tMenu = useTranslations("Products.menu");
  const [menu, setMenu] = useState(false);
  const [dialog, setDialog] = useState(false);
  return (
    <>
      <Popover open={menu} onOpenChange={setMenu}>
        <PopoverTrigger
          aria-label={tMenu("more")}
          className="flex size-10 items-center justify-center rounded-lg ring-1 ring-foreground/15 transition-colors duration-200 hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          <Ellipsis className="size-5" aria-hidden />
        </PopoverTrigger>
        <PopoverContent align="end" className="w-52 gap-0 p-1.5">
          <button
            type="button"
            onClick={() => {
              setMenu(false);
              setDialog(true);
            }}
            className="flex h-10 w-full items-center gap-2 rounded-md px-2.5 text-start text-sm text-destructive hover:bg-destructive/10 focus-visible:bg-destructive/10 focus-visible:outline-none"
          >
            <Trash2 className="size-4" aria-hidden />
            {t("button")}
          </button>
        </PopoverContent>
      </Popover>
      <DeleteProduct id={id} name={name} open={dialog} onOpenChange={setDialog} />
    </>
  );
}
