"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { ExternalLink, Eye, LoaderCircle, ReceiptText, X, ZoomIn, ZoomOut } from "lucide-react";
import { Button, buttonVariants } from "@/components/admin/ui/button";
import { Dialog, DialogClose, DialogContent, DialogTitle } from "@/components/admin/ui/dialog";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useReceiptUrl } from "../hooks";
import type { ReceiptView } from "../schemas";

const statusTone: Record<ReceiptView["status"], string> = {
  pending: "bg-warning-soft text-warning",
  accepted: "bg-success-soft text-success",
  rejected: "bg-danger-soft text-danger",
};

/**
 * Every receipt in upload order, each with its status and reject reason (SRS §6.4).
 * A receipt opens full size, with zoom. Images are private: each one is shown from a signed link
 * that lives 5 minutes, asked only when it is opened.
 */
export function ReceiptsSection({ orderId, receipts }: { orderId: number; receipts: ReceiptView[] }) {
  const t = useTranslations("Order.receipts");
  const [open, setOpen] = useState<ReceiptView | null>(null);

  return (
    <section className="rounded-xl p-4 ring-1 ring-foreground/10 sm:p-5">
      <h2 className="mb-3 flex items-center gap-2 text-base font-semibold">
        <ReceiptText className="size-5 text-primary" aria-hidden />
        {t("title")}
      </h2>

      {receipts.length === 0 ? (
        <p className="rounded-lg bg-muted px-3 py-4 text-center text-sm text-soft-foreground">{t("empty")}</p>
      ) : (
        <ol className="space-y-2.5">
          {receipts.map((receipt, index) => (
            <li key={receipt.id} className="flex flex-wrap items-center gap-3 rounded-lg bg-muted/60 px-3 py-2.5">
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2 font-medium">
                  {t("label", { n: index + 1 })}
                  <span className={cn("rounded-full px-2 py-0.5 text-xs font-semibold", statusTone[receipt.status])}>
                    {t(`status.${receipt.status}`)}
                  </span>
                </p>
                <p className="text-sm text-soft-foreground">{t("uploaded", { date: formatDateTime(receipt.created_at) })}</p>
                {receipt.reject_reason ? (
                  <p className="mt-1 text-sm text-danger">{t("rejectReason", { reason: receipt.reject_reason })}</p>
                ) : null}
              </div>
              <Button variant="outline" className="h-10 gap-1.5 rounded-lg bg-background px-3" onClick={() => setOpen(receipt)}>
                <Eye className="size-4" aria-hidden />
                {t("view")}
              </Button>
            </li>
          ))}
        </ol>
      )}

      <Dialog open={open !== null} onOpenChange={(next) => !next && setOpen(null)}>
        {open ? (
          <ReceiptViewer
            orderId={orderId}
            receipt={open}
            label={t("label", { n: receipts.findIndex((r) => r.id === open.id) + 1 })}
          />
        ) : null}
      </Dialog>
    </section>
  );
}

function ReceiptViewer({ orderId, receipt, label }: { orderId: number; receipt: ReceiptView; label: string }) {
  const t = useTranslations("Order.receipts");
  const signed = useReceiptUrl(orderId, receipt.id, true);
  const [zoomed, setZoomed] = useState(false);
  const [broken, setBroken] = useState(false);
  const tool = cn(buttonVariants({ variant: "outline", size: "icon" }), "size-10 rounded-lg");

  return (
    <DialogContent
      showCloseButton={false}
      className="flex h-[min(92dvh,56rem)] max-w-[calc(100%-1rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-3xl"
    >
      <div className="flex items-center gap-2 border-b px-3 py-2">
        <DialogTitle className="flex-1 truncate text-base">{label}</DialogTitle>
        <Button
          variant="outline"
          size="icon"
          className="size-10 rounded-lg"
          aria-label={zoomed ? t("zoomOut") : t("zoomIn")}
          aria-pressed={zoomed}
          disabled={!signed.data || broken}
          onClick={() => setZoomed((value) => !value)}
        >
          {zoomed ? <ZoomOut className="size-5" aria-hidden /> : <ZoomIn className="size-5" aria-hidden />}
        </Button>
        {signed.data ? (
          <a href={signed.data.url} target="_blank" rel="noopener noreferrer" className={tool} aria-label={t("openNew")}>
            <ExternalLink className="size-5" aria-hidden />
          </a>
        ) : null}
        <DialogClose render={<Button variant="ghost" size="icon" className="size-10 rounded-lg" aria-label={t("close")} />}>
          <X className="size-5" aria-hidden />
        </DialogClose>
      </div>

      <div className={cn("min-h-0 flex-1 bg-muted", zoomed ? "overflow-auto" : "flex items-center justify-center overflow-hidden p-3")}>
        {signed.isPending ? (
          <p className="flex items-center gap-2 text-sm text-soft-foreground">
            <LoaderCircle className="size-5 animate-spin" aria-hidden />
            {t("loading")}
          </p>
        ) : signed.isError || broken ? (
          <div className="flex flex-col items-center gap-3 text-center">
            <p className="text-sm text-soft-foreground">{t("error")}</p>
            <Button
              variant="outline"
              onClick={() => {
                setBroken(false);
                void signed.refetch();
              }}
            >
              {t("retry")}
            </Button>
          </div>
        ) : (
          // Private image from a short-lived signed link: never through next/image (it would cache it).
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={signed.data.url}
            alt={label}
            onError={() => setBroken(true)}
            onClick={() => setZoomed((value) => !value)}
            className={cn(
              "select-none",
              zoomed ? "w-[200%] max-w-none cursor-zoom-out" : "max-h-full max-w-full cursor-zoom-in rounded-md object-contain",
            )}
          />
        )}
      </div>
    </DialogContent>
  );
}
