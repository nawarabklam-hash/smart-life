"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { CircleCheck, Info, LoaderCircle, MessageSquareText, Plus } from "lucide-react";
import { Badge } from "@/components/admin/Badge";
import { GroupHead } from "@/components/admin/GroupHead";
import { Button } from "@/components/admin/ui/button";
import { ApiError } from "@/lib/api/errors";
import { useSaveDistrict } from "../hooks";
import type { CustomDistrict } from "../schemas";

const keyOf = (item: CustomDistrict) => `${item.governorate_id}:${item.text}`;

/** A typed district, with the official one it most likely means (found on the server, match.ts). */
export type CustomDistrictRow = CustomDistrict & { same?: string };

/**
 * "Districts customers typed" (SRS §6.10), owner's design: texts entered with "another district",
 * most used first, each with one button that adds it to its governorate's official list (POST
 * /admin/districts); the server then leaves it out of this list. When the text looks like a district
 * already in the list ("مزة" / "المزة"), a line says so, to avoid a copy. Merging into that district
 * and ignoring a text wait for the backend (BACKEND_REQUESTS). `showGovernorate` is off on a
 * governorate's own page.
 */
export function CustomDistricts({ items, showGovernorate }: { items: CustomDistrictRow[]; showGovernorate: boolean }) {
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
    <section className="grid gap-4 rounded-xl border border-line bg-card p-4 sm:p-5" aria-labelledby="custom-title">
      <GroupHead
        icon={MessageSquareText}
        id="custom-title"
        title={t("title")}
        hint={t("hint")}
        side={items.length > 0 ? <Badge tone="warning">{t("new", { count: items.length })}</Badge> : null}
      />

      {message ? (
        <p
          role={message.kind === "error" ? "alert" : "status"}
          className={
            message.kind === "error"
              ? "rounded-lg bg-danger-soft px-3 py-2.5 text-sm/6 text-destructive"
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
        <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line">
          {items.map((item) => (
            <li key={keyOf(item)} className="grid gap-2 bg-card px-3 py-2.5">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[0.9375rem] font-bold">{item.text}</span>
                  {showGovernorate ? <span className="block text-xs text-soft-foreground">{item.governorate_name}</span> : null}
                </span>
                <span className="shrink-0 text-sm text-soft-foreground tabular-nums">{t("count", { count: item.count })}</span>
                <Button
                  type="button"
                  variant={item.same ? "outline" : "default"}
                  className="h-10 gap-1.5 rounded-lg px-3"
                  disabled={busy}
                  aria-label={t("addLabel", { name: item.text, governorate: item.governorate_name })}
                  onClick={() => add(item)}
                >
                  {adding === keyOf(item) ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : <Plus className="size-4" aria-hidden />}
                  {t("add")}
                </Button>
              </div>
              {item.same ? (
                <p className="flex items-start gap-2 rounded-md bg-info-soft px-2.5 py-1.5 text-[0.8125rem] text-info">
                  <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                  {t("same", { name: item.same })}
                </p>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
