"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { ExternalLink, LoaderCircle, RotateCw } from "lucide-react";
import { Button } from "@/components/admin/ui/button";

/**
 * The commercial register image (SRS §6.8, "full size"). It is private: the server sends a signed
 * link that lives 5 minutes. The image opens full size in a new tab; when the link has expired,
 * "refresh" asks the server for a new one.
 */
export function CrImage({ url, shop }: { url: string; shop: string }) {
  const t = useTranslations("Traders.cr");
  const router = useRouter();
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const [refreshing, startRefresh] = useTransition();

  // A new link from the server (after refresh) is tried again.
  if (failedUrl === url) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-lg bg-muted px-3 py-6 text-center">
        <p className="text-sm text-soft-foreground">{t("expired")}</p>
        <Button type="button" variant="outline" className="h-10 gap-1.5 rounded-lg" disabled={refreshing} onClick={() => startRefresh(() => router.refresh())}>
          {refreshing ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : <RotateCw className="size-4" aria-hidden />}
          {t("refresh")}
        </Button>
      </div>
    );
  }

  return (
    <div className="grid gap-2">
      <a href={url} target="_blank" rel="noopener noreferrer" className="block overflow-hidden rounded-lg bg-muted">
        {/* Private image from a short-lived signed link: never through next/image (it would cache it). */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={url}
          alt={t("alt", { shop })}
          onError={() => setFailedUrl(url)}
          className="mx-auto max-h-96 w-full object-contain"
        />
      </a>
      <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline">
        <ExternalLink className="size-4" aria-hidden />
        {t("open")}
      </a>
    </div>
  );
}
