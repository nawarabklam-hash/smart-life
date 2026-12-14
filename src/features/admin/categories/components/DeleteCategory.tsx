"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { EyeOff, LoaderCircle, Trash2 } from "lucide-react";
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
import { useDeleteCategory, useSaveCategory } from "../hooks";

/** Why a delete was refused: the counts in 409 IN_USE details (REQ7). */
type InUse = { products: number; children: number; coupons: number };

function inUseOf(details: Record<string, unknown>): InUse | undefined {
  if (!["products_count", "children_count", "coupons_count"].some((key) => key in details)) return undefined;
  const count = (key: string) => (typeof details[key] === "number" ? (details[key] as number) : 0);
  return { products: count("products_count"), children: count("children_count"), coupons: count("coupons_count") };
}

/**
 * Deletes an empty category (owner only, SRS §6.1). The server refuses one still in use with 409
 * IN_USE: with its counts (REQ7) the dialog says why (products, sub-categories, a coupon) and offers
 * "hide the category" instead, the only way out when a used coupon points to it. Without counts,
 * the server's message as is. After a delete the tree opens.
 */
export function DeleteCategory({ id, name, visible }: { id: number; name: string; visible: boolean }) {
  const t = useTranslations("Categories.delete");
  const router = useRouter();
  const remove = useDeleteCategory(id);
  const hide = useSaveCategory(id);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const [inUse, setInUse] = useState<InUse | undefined>();
  const [leaving, startLeaving] = useTransition();
  const busy = remove.isPending || hide.isPending || leaving;

  function confirm() {
    setError(undefined);
    remove.mutate(undefined, {
      onSuccess: () => startLeaving(() => router.push("/admin/categories")),
      onError: (failure) => {
        const apiError = failure instanceof ApiError ? failure : new ApiError(0, null);
        const counts = apiError.code === "IN_USE" ? inUseOf(apiError.details) : undefined;
        if (counts) setInUse(counts);
        else setError(apiError.message || t("error"));
        if (apiError.status === 401 || apiError.status === 404) startLeaving(() => router.refresh());
      },
    });
  }

  /** The way out when it cannot be deleted: hide it from the store (PATCH is_visible false). */
  function hideInstead() {
    setError(undefined);
    hide.mutate(
      { is_visible: false },
      {
        onSuccess: () =>
          startLeaving(() => {
            setOpen(false);
            router.refresh();
          }),
        onError: (failure) => {
          const apiError = failure instanceof ApiError ? failure : new ApiError(0, null);
          setError(apiError.message || t("error"));
        },
      },
    );
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (busy) return;
        setOpen(next);
        if (next) {
          setError(undefined);
          setInUse(undefined);
        }
      }}
    >
      <DialogTrigger render={<Button variant="outline" className="h-10 gap-1.5 rounded-lg px-3 border-danger-line text-destructive hover:bg-danger-soft hover:text-destructive" />}>
        <Trash2 className="size-4" aria-hidden />
        {t("button")}
      </DialogTrigger>
      <DialogContent className="gap-5 sm:max-w-md" showCloseButton={false}>
        <DialogHeader>
          <DialogTitle className="text-lg/7 font-semibold">{t("title", { name })}</DialogTitle>
          <DialogDescription className="text-sm/6 text-soft-foreground">{t("text")}</DialogDescription>
        </DialogHeader>
        {inUse ? (
          <div role="alert" className="grid gap-1.5 rounded-lg bg-warning-soft px-3 py-2.5 text-sm/6 text-warning">
            <p className="font-semibold">{t("inUse.title")}</p>
            <ul className="list-disc ps-5">
              {inUse.products ? <li>{t("inUse.products", { count: inUse.products })}</li> : null}
              {inUse.children ? <li>{t("inUse.children", { count: inUse.children })}</li> : null}
              {inUse.coupons ? <li>{t("inUse.coupons")}</li> : null}
            </ul>
            {visible ? <p>{t("inUse.hideHint")}</p> : null}
          </div>
        ) : null}
        {error ? (
          <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2.5 text-sm/6 text-destructive">
            {error}
          </p>
        ) : null}
        <DialogFooter>
          <DialogClose render={<Button type="button" variant="outline" className="h-11 rounded-lg px-4" disabled={busy} />}>
            {t("back")}
          </DialogClose>
          {inUse ? (
            visible ? (
              <Button type="button" className="h-11 gap-1.5 rounded-lg px-4" loading={hide.isPending || leaving} disabled={busy} onClick={hideInstead}>
                {hide.isPending || leaving ? null : <EyeOff className="size-4" aria-hidden />}
                {t("inUse.hide")}
              </Button>
            ) : null
          ) : (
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
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
