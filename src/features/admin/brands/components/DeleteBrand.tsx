"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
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
import { useDeleteBrand } from "../hooks";
import { brandProductsHref } from "../schemas";

/**
 * The last card of a brand's page (owner only, SRS §6.1, owner's design): "delete the brand". The
 * server deletes only a brand no product uses (409 IN_USE), so with products the card says why it
 * cannot, and links to them, instead of offering a button that always fails.
 */
export function DeleteBrandCard({ id, name, productsCount }: { id: number; name: string; productsCount: number }) {
  const t = useTranslations("Brands.delete");
  return (
    <section className="space-y-3 rounded-xl border border-danger-line bg-card p-4 sm:p-5">
      <div>
        <h2 className="text-base font-semibold">{t("cardTitle")}</h2>
        <p className="mt-0.5 text-sm/6 text-soft-foreground">
          {productsCount > 0 ? t("inUse", { count: productsCount }) : t("cardText")}
        </p>
      </div>
      {productsCount > 0 ? (
        <Link href={brandProductsHref(id)} className="inline-block text-sm font-medium text-primary hover:underline">
          {t("seeProducts")}
        </Link>
      ) : (
        <DeleteBrand id={id} name={name} />
      )}
    </section>
  );
}

/** The red button and its confirm dialog. After a delete the list opens. */
function DeleteBrand({ id, name }: { id: number; name: string }) {
  const t = useTranslations("Brands.delete");
  const router = useRouter();
  const remove = useDeleteBrand(id);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const [leaving, startLeaving] = useTransition();
  const busy = remove.isPending || leaving;

  function confirm() {
    setError(undefined);
    remove.mutate(undefined, {
      onSuccess: () => startLeaving(() => router.push("/admin/brands")),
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
      <DialogTrigger render={<Button variant="outline" className="h-10 gap-1.5 rounded-lg border-destructive/60 px-3 text-destructive hover:bg-destructive/5 hover:text-destructive" />}>
        <Trash2 className="size-4" aria-hidden />
        {t("button")}
      </DialogTrigger>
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
