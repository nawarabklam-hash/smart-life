"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { CircleCheck, LoaderCircle, MessageSquareText, Plus } from "lucide-react";
import { Button } from "@/components/admin/ui/button";
import { ApiError } from "@/lib/api/errors";
import { useSaveDistrict } from "../hooks";
import type { CustomDistrict } from "../schemas";

const keyOf = (item: CustomDistrict) => `${item.governorate_id}:${item.text}`;

/**
 * "Districts customers typed" (SRS §6.10): texts entered with "another district", most used first,
 * each with one button that adds it to its governorate's official list (POST /admin/districts).
 * The server then leaves it out of this list. `showGovernorate` is off on a governorate's own page.
 */
export function CustomDistricts({ items, showGovernorate }: { items: CustomDistrict[]; showGovernorate: boolean }) {
  const t = useTranslations("Locations.custom");
  const router = useRouter();
  const save = useSaveDistrict(undefined);
  const [adding, setAdding] = useState<string | null>(null);
  const [message, setMessage] = useState<{ kind: "added" | "error"; text: string } | undefined>();
  const [refreshing, startRefresh] = useTransition();
  const busy = save.isPending || refreshing;

  function add(item: CustomDistrict) {
    setAdding(keyOf(item));
    setMessage(undefined);
    save.mutate(
      { governorate_id: item.governorate_id, name_ar: item.text, is_visible: true },
      {
        onSuccess: () => {
          setMessage({ kind: "added", text: t("added", { name: item.text, governorate: item.governorate_name }) });
          startRefresh(() => router.refresh());
        },
        onError: (failure) => {
          const apiError = failure instanceof ApiError ? failure : new ApiError(0, null);
          const fieldMessage = apiError.fieldErrors.name_ar?.[0];
          setMessage({ kind: "error", text: fieldMessage || apiError.message || t("error") });
        },
        onSettled: () => setAdding(null),
      },
    );
  }

  return (
    <section className="grid gap-4 rounded-xl p-4 ring-1 ring-foreground/10 sm:p-5" aria-labelledby="custom-title">
      <div>
        <h2 id="custom-title" className="flex items-center gap-2 text-base font-semibold">
          <MessageSquareText className="size-5 text-primary" aria-hidden />
          {t("title")} <span className="text-sm font-normal text-soft-foreground">({items.length})</span>
        </h2>
        <p className="mt-0.5 text-sm text-soft-foreground">{t("hint")}</p>
      </div>

      {message ? (
        <p
          role={message.kind === "error" ? "alert" : "status"}
          className={
            message.kind === "error"
              ? "rounded-lg bg-destructive/10 px-3 py-2.5 text-sm/6 text-destructive"
              : "flex items-center gap-2 rounded-lg bg-success-soft px-3 py-2.5 text-sm/6 font-medium text-success"
          }
        >
          {message.kind === "added" ? <CircleCheck className="size-4.5 shrink-0" aria-hidden /> : null}
          {message.text}
        </p>
      ) : null}

      {items.length === 0 ? (
        <p className="rounded-lg bg-muted/60 px-3 py-6 text-center text-soft-foreground">{t("empty")}</p>
      ) : (
        <ul className="divide-y overflow-hidden rounded-lg ring-1 ring-foreground/10">
          {items.map((item) => (
            <li key={keyOf(item)} className="flex flex-wrap items-center gap-x-3 gap-y-2 bg-card px-3 py-2.5">
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[0.9375rem] font-medium">{item.text}</span>
                <span className="block text-sm text-soft-foreground">
                  {showGovernorate ? `${item.governorate_name} · ` : ""}
                  {t("count", { count: item.count })}
                </span>
              </span>
              <Button
                type="button"
                variant="outline"
                className="h-10 gap-1.5 rounded-lg px-3"
                disabled={busy}
                aria-label={t("addLabel", { name: item.text, governorate: item.governorate_name })}
                onClick={() => add(item)}
              >
                {adding === keyOf(item) ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : <Plus className="size-4" aria-hidden />}
                {t("add")}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
