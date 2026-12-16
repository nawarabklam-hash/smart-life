"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { ChevronDown, CircleCheck, EyeOff, GitMerge, Info, LoaderCircle, Pencil, Plus, Undo2 } from "lucide-react";
import { ActionDialog } from "@/components/admin/ActionDialog";
import { Badge } from "@/components/admin/Badge";
import { formInputClass } from "@/components/admin/FormParts";
import { foldBodyClass, foldClass, foldSummaryClass, GroupHead } from "@/components/admin/GroupHead";
import { Button } from "@/components/admin/ui/button";
import { Dialog } from "@/components/admin/ui/dialog";
import { Field, FieldDescription, FieldLabel } from "@/components/admin/ui/field";
import { Input } from "@/components/admin/ui/input";
import { ApiError } from "@/lib/api/errors";
import { useIgnoreDistrict, useMergeDistrict, useSaveDistrict } from "../hooks";
import type { CustomDistrict } from "../schemas";

const keyOf = (item: CustomDistrict) => `${item.governorate_id}:${item.text}`;

/** A typed district, with the official one it most likely means (found on the server, match.ts). */
export type CustomDistrictRow = CustomDistrict & { same?: { id: number; name: string } };

type Message = { kind: "done" | "error"; text: string };

/**
 * "Districts customers typed" (SRS §6.10, REQ13 18), owner's design: texts entered with "another
 * district", most used first. Each can be added to the governorate's list (as typed, or under a
 * corrected name), merged into the official district it looks like, or hidden; adding and merging
 * link its orders. Hidden texts fold at the bottom with "undo". `showGovernorate` is off on a
 * governorate's own page.
 */
export function CustomDistricts({ items, ignored, showGovernorate }: { items: CustomDistrictRow[]; ignored: CustomDistrict[]; showGovernorate: boolean }) {
  const t = useTranslations("Locations.custom");
  const router = useRouter();
  const save = useSaveDistrict(undefined);
  const merge = useMergeDistrict();
  const ignore = useIgnoreDistrict();
  const [working, setWorking] = useState<string | null>(null);
  const [renaming, setRenaming] = useState<CustomDistrict | null>(null);
  const [renameError, setRenameError] = useState<string>();
  const [message, setMessage] = useState<Message>();
  const [refreshing, startRefresh] = useTransition();
  const busy = save.isPending || merge.isPending || ignore.isPending || refreshing;

  const failed = (failure: unknown, field?: string) => {
    const apiError = failure instanceof ApiError ? failure : new ApiError(0, null);
    return (field ? apiError.fieldErrors[field]?.[0] : undefined) || apiError.message || t("error");
  };
  const done = (text: string) => {
    setMessage({ kind: "done", text });
    startRefresh(() => router.refresh());
  };

  function add(item: CustomDistrict, name?: string) {
    setWorking(keyOf(item));
    setMessage(undefined);
    setRenameError(undefined);
    const corrected = name && name !== item.text;
    save.mutate(
      { governorate_id: item.governorate_id, name_ar: name ?? item.text, is_visible: true, from_text: corrected ? item.text : undefined },
      {
        onSuccess: () => {
          setRenaming(null);
          done(t("added", { name: name ?? item.text, governorate: item.governorate_name }));
        },
        onError: (failure) => (renaming ? setRenameError(failed(failure, "name_ar")) : setMessage({ kind: "error", text: failed(failure, "name_ar") })),
        onSettled: () => setWorking(null),
      },
    );
  }

  function mergeInto(item: CustomDistrictRow) {
    if (!item.same) return;
    setWorking(keyOf(item));
    setMessage(undefined);
    merge.mutate(
      { id: item.same.id, text: item.text },
      {
        onSuccess: (result) => done(t("merged", { text: item.text, name: item.same?.name ?? "", count: result.linked_orders })),
        onError: (failure) => setMessage({ kind: "error", text: failed(failure, "text") }),
        onSettled: () => setWorking(null),
      },
    );
  }

  function setIgnored(item: CustomDistrict, undo: boolean) {
    setWorking(keyOf(item));
    setMessage(undefined);
    ignore.mutate(
      { governorate_id: item.governorate_id, text: item.text, undo },
      {
        onSuccess: () => done(undo ? t("restored", { text: item.text }) : t("hidden", { text: item.text })),
        onError: (failure) => setMessage({ kind: "error", text: failed(failure) }),
        onSettled: () => setWorking(null),
      },
    );
  }

  const spinner = (item: CustomDistrict, icon: React.ReactNode) =>
    working === keyOf(item) ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : icon;

  return (
    <section className="grid gap-4 rounded-xl border border-line bg-card p-4 sm:p-5" aria-labelledby="custom-title">
      <GroupHead
        icon={Info}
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
              ? "rounded-lg bg-danger-soft px-3 py-2.5 text-sm/6 text-danger"
              : "flex items-center gap-2 rounded-lg bg-success-soft px-3 py-2.5 text-sm/6 font-medium text-success"
          }
        >
          {message.kind === "done" ? <CircleCheck className="size-4.5 shrink-0" aria-hidden /> : null}
          {message.text}
        </p>
      ) : null}

      {items.length === 0 ? (
        <p className="rounded-lg bg-row-hover px-3 py-6 text-center text-soft-foreground">{t("empty")}</p>
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line">
          {items.map((item) => (
            <li key={keyOf(item)} className="grid gap-2 bg-card px-3 py-2.5">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[0.9375rem] font-bold">{item.text}</span>
                  {showGovernorate ? <span className="block text-xs text-soft-foreground">{item.governorate_name}</span> : null}
                </span>
                <span className="shrink-0 text-sm text-soft-foreground tabular-nums">{t("count", { count: item.count })}</span>
              </div>
              {item.same ? (
                <p className="flex items-start gap-2 rounded-md bg-info-soft px-2.5 py-1.5 text-[0.8125rem] text-info">
                  <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                  {t("same", { name: item.same.name })}
                </p>
              ) : null}
              <div className="flex flex-wrap gap-2">
                {item.same ? (
                  <Button type="button" className="h-9 gap-1.5 rounded-lg px-3" disabled={busy} onClick={() => mergeInto(item)}>
                    {spinner(item, <GitMerge className="size-4" aria-hidden />)}
                    {t("merge", { name: item.same.name })}
                  </Button>
                ) : null}
                <Button
                  type="button"
                  variant={item.same ? "outline" : "default"}
                  className="h-9 gap-1.5 rounded-lg px-3"
                  disabled={busy}
                  aria-label={t("addLabel", { name: item.text, governorate: item.governorate_name })}
                  onClick={() => add(item)}
                >
                  {item.same ? <Plus className="size-4" aria-hidden /> : spinner(item, <Plus className="size-4" aria-hidden />)}
                  {t("add")}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="h-9 gap-1.5 rounded-lg px-3"
                  disabled={busy}
                  onClick={() => {
                    setRenameError(undefined);
                    setRenaming(item);
                  }}
                >
                  <Pencil className="size-4" aria-hidden />
                  {t("addAs")}
                </Button>
                <Button type="button" variant="ghost" className="h-9 gap-1.5 rounded-lg px-3 text-soft-foreground" disabled={busy} onClick={() => setIgnored(item, false)}>
                  <EyeOff className="size-4" aria-hidden />
                  {t("ignore")}
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {ignored.length > 0 ? (
        <details className={foldClass}>
          <summary className={foldSummaryClass}>
            <span className="flex-1">{t("ignoredTitle", { count: ignored.length })}</span>
            <ChevronDown className="size-4 transition-transform duration-200 group-open:rotate-180" aria-hidden />
          </summary>
          <ul className={`${foldBodyClass} gap-2`}>
            {ignored.map((item) => (
              <li key={keyOf(item)} className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="min-w-0 flex-1 text-sm">
                  {item.text}
                  {showGovernorate ? <span className="text-xs text-soft-foreground"> · {item.governorate_name}</span> : null}
                </span>
                <Button type="button" variant="outline" className="h-8 gap-1.5 rounded-lg px-3" disabled={busy} onClick={() => setIgnored(item, true)}>
                  {spinner(item, <Undo2 className="size-4" aria-hidden />)}
                  {t("undo")}
                </Button>
              </li>
            ))}
          </ul>
        </details>
      ) : null}

      <Dialog
        open={renaming !== null}
        onOpenChange={(open) => {
          if (!open && !busy) setRenaming(null);
        }}
      >
        {renaming ? <RenameDialog key={keyOf(renaming)} item={renaming} busy={busy} error={renameError} onSubmit={(name) => add(renaming, name)} /> : null}
      </Dialog>
    </section>
  );
}

/** "Add under another name": the typed text corrected, sent with from_text so its orders follow. */
function RenameDialog({ item, busy, error, onSubmit }: { item: CustomDistrict; busy: boolean; error?: string; onSubmit: (name: string) => void }) {
  const t = useTranslations("Locations.custom");
  const [name, setName] = useState(item.text);
  return (
    <ActionDialog
      title={t("addAsTitle")}
      description={t("addAsText", { text: item.text, governorate: item.governorate_name })}
      submitLabel={t("add")}
      busy={busy}
      error={error}
      canSubmit={name.trim().length > 0}
      onSubmit={() => onSubmit(name.trim())}
    >
      <Field>
        <FieldLabel htmlFor="district-rename">{t("addAsName")}</FieldLabel>
        <Input id="district-rename" value={name} onChange={(event) => setName(event.target.value)} maxLength={120} autoFocus className={formInputClass} />
        <FieldDescription>{t("addAsHint")}</FieldDescription>
      </Field>
    </ActionDialog>
  );
}
