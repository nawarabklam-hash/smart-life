"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Copy, LoaderCircle } from "lucide-react";
import { Button } from "@/components/admin/ui/button";
import { ApiError } from "@/lib/api/errors";
import { useDuplicateProduct } from "../hooks";

/**
 * "Copy the product" (SRS §6.5): the server copies every field, option and picture into a hidden
 * product with "(نسخة)" in its name, and the copy's page opens.
 */
export function DuplicateProduct({ id }: { id: number }) {
  const t = useTranslations("Products.duplicate");
  const router = useRouter();
  const duplicate = useDuplicateProduct(id);
  const [error, setError] = useState<string | undefined>();
  const [leaving, startLeaving] = useTransition();
  const busy = duplicate.isPending || leaving;

  function run() {
    setError(undefined);
    duplicate.mutate(undefined, {
      onSuccess: (copy) => startLeaving(() => router.push(`/admin/products/${copy.id}`)),
      onError: (failure) => {
        const apiError = failure instanceof ApiError ? failure : new ApiError(0, null);
        setError(apiError.message || t("error"));
        if (apiError.status === 401 || apiError.status === 404) startLeaving(() => router.refresh());
      },
    });
  }

  return (
    <div className="grid gap-1">
      <Button type="button" variant="outline" className="h-10 gap-1.5 rounded-lg px-3" disabled={busy} onClick={run}>
        {busy ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : <Copy className="size-4" aria-hidden />}
        {busy ? t("busy") : t("button")}
      </Button>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
