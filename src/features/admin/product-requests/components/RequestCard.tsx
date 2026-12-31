"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useNow, useTranslations } from "next-intl";
import { Check, ImageOff, LoaderCircle, MessageCircle, Phone, RotateCcw, Trash2, X } from "lucide-react";
import { ActionDialog } from "@/components/admin/ActionDialog";
import { Badge } from "@/components/admin/Badge";
import { Button, buttonVariants } from "@/components/admin/ui/button";
import { Dialog, DialogTrigger } from "@/components/admin/ui/dialog";
import { ApiError } from "@/lib/api/errors";
import { formatRelativeTime } from "@/lib/format";
import { phoneLink, whatsappLink } from "@/lib/links";
import { cn } from "@/lib/utils";
import { useDeleteRequest, useSetRequestStatus } from "../hooks";
import type { AdminProductRequest, RequestStatus } from "../schemas";

const tone = { new: "warning", available: "success", declined: "neutral" } as const satisfies Record<RequestStatus, string>;

/** One request: the picture (opens full size), the customer's words, who asked, and what to do with it. */
export function RequestCard({ request, canCustomers }: { request: AdminProductRequest; canCustomers: boolean }) {
  const t = useTranslations("ProductRequests");
  const now = useNow({ updateInterval: 60_000 });
  const router = useRouter();
  const setStatus = useSetRequestStatus(request.id);
  const [refreshing, startRefresh] = useTransition();
  const [error, setError] = useState<string>();
  const busy = setStatus.isPending || refreshing;
  const { customer } = request;
  const call = phoneLink(customer.phone);
  const whatsapp = whatsappLink(customer.phone);
  const action = cn(buttonVariants({ variant: "outline" }), "h-10 flex-1 gap-1.5 rounded-lg bg-card px-3");

  function change(status: RequestStatus) {
    setError(undefined);
    setStatus.mutate(status, {
      onSuccess: () => startRefresh(() => router.refresh()),
      onError: (failure) => {
        const apiError = failure instanceof ApiError ? failure : new ApiError(0, null);
        setError(apiError.message || t("error"));
        if (apiError.status === 401 || apiError.status === 404) startRefresh(() => router.refresh());
      },
    });
  }

  return (
    <article className="flex w-full flex-col gap-3 rounded-xl border border-line bg-card p-4">
      <div className="flex items-center justify-between gap-2">
        <Badge tone={tone[request.status]} dot>
          {t(`status.${request.status}`)}
        </Badge>
        <time dateTime={request.created_at} className="text-[0.8125rem] text-soft-foreground">
          {formatRelativeTime(request.created_at, now, "ar")}
        </time>
      </div>

      {request.image_url ? <RequestPicture url={request.image_url} alt={t("imageAlt", { name: customer.name })} /> : null}
      {request.description ? (
        <p dir="auto" className="text-[0.9375rem]/6 break-words whitespace-pre-line">
          {request.description}
        </p>
      ) : null}

      <div className="mt-auto grid gap-3 border-t border-line pt-3">
        <div className="min-w-0">
          <p className="truncate font-semibold">
            {canCustomers ? (
              <Link href={`/admin/customers/${customer.id}`} className="text-primary underline-offset-4 hover:underline">
                {customer.name}
              </Link>
            ) : (
              customer.name
            )}
          </p>
          {customer.phone ? (
            <bdi dir="ltr" className="text-[0.8125rem] text-soft-foreground tabular-nums">
              {customer.phone}
            </bdi>
          ) : null}
        </div>
        {call || whatsapp ? (
          <div className="flex gap-2">
            {whatsapp ? (
              <a href={whatsapp} target="_blank" rel="noopener noreferrer" className={action}>
                <MessageCircle className="size-4" aria-hidden />
                {t("whatsapp")}
              </a>
            ) : null}
            {call ? (
              <a href={call} className={action}>
                <Phone className="size-4" aria-hidden />
                {t("call")}
              </a>
            ) : null}
          </div>
        ) : null}
        <div className="flex gap-2">
          {request.status === "new" ? (
            <>
              <Button type="button" disabled={busy} onClick={() => change("available")} className="h-10 flex-1 gap-1.5 rounded-lg px-3">
                {busy ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : <Check className="size-4" aria-hidden />}
                {t("markAvailable")}
              </Button>
              <Button type="button" variant="outline" disabled={busy} onClick={() => change("declined")} className="h-10 flex-1 gap-1.5 rounded-lg px-3">
                <X className="size-4" aria-hidden />
                {t("markDeclined")}
              </Button>
            </>
          ) : (
            <Button type="button" variant="outline" disabled={busy} onClick={() => change("new")} className="h-10 flex-1 gap-1.5 rounded-lg px-3">
              {busy ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : <RotateCcw className="size-4" aria-hidden />}
              {t("markNew")}
            </Button>
          )}
          <DeleteRequest id={request.id} name={customer.name} />
        </div>
        {error ? (
          <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-sm/6 text-destructive">
            {error}
          </p>
        ) : null}
      </div>
    </article>
  );
}

/**
 * The private picture, from a signed link that lives 5 minutes: whole, never cropped, full size in a
 * new tab. When the link has expired, "refresh" asks the server for a new one.
 */
function RequestPicture({ url, alt }: { url: string; alt: string }) {
  const t = useTranslations("ProductRequests");
  const router = useRouter();
  const [failed, setFailed] = useState<string>();
  const [refreshing, startRefresh] = useTransition();

  if (failed === url) {
    return (
      <div className="flex h-56 flex-col items-center justify-center gap-3 rounded-lg bg-muted px-3 text-center text-sm text-soft-foreground">
        <ImageOff className="size-6 text-muted-foreground" aria-hidden />
        {t("imageExpired")}
        <Button type="button" variant="outline" disabled={refreshing} onClick={() => startRefresh(() => router.refresh())} className="h-9 rounded-lg px-3">
          {t("refresh")}
        </Button>
      </div>
    );
  }
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className="block overflow-hidden rounded-lg bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none">
      {/* Private image from a short-lived signed link: never through next/image (it would cache it). */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={url}
        alt={alt}
        ref={(img) => {
          if (img?.complete && img.naturalWidth === 0) setFailed(url);
        }}
        onError={() => setFailed(url)}
        className="h-56 w-full object-contain"
      />
    </a>
  );
}

/** Deletes the request and its picture after a confirm. */
function DeleteRequest({ id, name }: { id: number; name: string }) {
  const t = useTranslations("ProductRequests.delete");
  const router = useRouter();
  const remove = useDeleteRequest(id);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string>();
  const [refreshing, startRefresh] = useTransition();
  const busy = remove.isPending || refreshing;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (busy) return;
        setOpen(next);
        if (next) setError(undefined);
      }}
    >
      <DialogTrigger
        render={
          <Button
            type="button"
            variant="outline"
            aria-label={t("button", { name })}
            className="size-10 shrink-0 rounded-lg border-danger-line p-0 text-destructive hover:bg-danger-soft hover:text-destructive"
          />
        }
      >
        <Trash2 className="size-4" aria-hidden />
      </DialogTrigger>
      <ActionDialog
        title={t("title")}
        description={t("text")}
        submitLabel={t("confirm")}
        destructive
        busy={busy}
        error={error}
        onSubmit={() => {
          setError(undefined);
          remove.mutate(undefined, {
            onSuccess: () => startRefresh(() => router.refresh()),
            onError: (failure) => setError((failure instanceof ApiError && failure.message) || t("error")),
          });
        }}
      />
    </Dialog>
  );
}
