"use client";

import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Eye, EyeOff, FolderInput, Trash2, X } from "lucide-react";
import { ActionDialog } from "@/components/admin/ActionDialog";
import { useToast } from "@/components/admin/Toast";
import { Button } from "@/components/admin/ui/button";
import { Dialog } from "@/components/admin/ui/dialog";
import { Field, FieldLabel } from "@/components/admin/ui/field";
import { NativeSelect, NativeSelectOptGroup, NativeSelectOption } from "@/components/admin/ui/native-select";
import { isApiError } from "@/lib/api/errors";
import { useBulkProducts, type BulkProductAction } from "../hooks";
import { categoryChoices, type AdminCategory } from "../schemas";

/** The API takes at most 100 ids per call (REQ11); a page holds fewer, so this is a guard. */
export const BULK_MAX = 100;

type Ask = "move" | "delete" | null;

/**
 * The bar over the list while products are ticked (REQ11): show, hide, move to a category, and delete
 * (the owner, catalog.delete). Move and delete ask first. After it: a toast, the ticks cleared, and
 * the page refreshed from the server (tabs and counts follow).
 */
export function BulkBar({
  ids,
  categories,
  canDelete,
  onClear,
}: {
  ids: number[];
  categories: AdminCategory[];
  canDelete: boolean;
  onClear: () => void;
}) {
  const t = useTranslations("Products.bulk");
  const router = useRouter();
  const toast = useToast();
  const bulk = useBulkProducts();
  const fieldId = useId();
  const [ask, setAsk] = useState<Ask>(null);
  const [categoryId, setCategoryId] = useState("");
  const [error, setError] = useState<string>();
  const [refreshing, startRefresh] = useTransition();
  const busy = bulk.isPending || refreshing;

  function run(action: BulkProductAction) {
    setError(undefined);
    bulk.mutate(action, {
      onSuccess: (result) => {
        setAsk(null);
        if ("changed" in result) {
          toast.show({ kind: "success", text: t("done.changed", { count: result.changed }) });
        } else if (result.in_use.length > 0) {
          toast.show({ kind: "success", text: t("done.partial", { deleted: result.deleted.length, kept: result.in_use.length }) });
        } else {
          toast.show({ kind: "success", text: t("done.deleted", { count: result.deleted.length }) });
        }
        onClear();
        startRefresh(() => router.refresh());
      },
      onError: (cause) => {
        const text = isApiError(cause) && cause.message ? cause.message : t("error");
        if (ask) setError(text);
        else toast.show({ kind: "error", text });
      },
    });
  }

  const open = (next: Ask) => {
    setError(undefined);
    setCategoryId("");
    setAsk(next);
  };

  return (
    <div
      role="region"
      aria-label={t("label")}
      className="animate-rise sticky bottom-4 z-20 flex flex-wrap items-center gap-2 rounded-xl bg-navy px-3 py-2.5 text-white shadow-lg"
    >
      <p className="me-auto flex items-center gap-1 text-sm font-semibold">
        <button
          type="button"
          onClick={onClear}
          aria-label={t("clear")}
          className="rounded-md p-1 text-nav-text hover:bg-navy-2 hover:text-white focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
        >
          <X className="size-4" aria-hidden />
        </button>
        {t("selected", { count: ids.length })}
      </p>
      <BarButton icon={Eye} label={t("show")} disabled={busy} onClick={() => run({ kind: "show", ids })} />
      <BarButton icon={EyeOff} label={t("hide")} disabled={busy} onClick={() => run({ kind: "hide", ids })} />
      <BarButton icon={FolderInput} label={t("move")} disabled={busy} onClick={() => open("move")} />
      {canDelete ? <BarButton icon={Trash2} label={t("delete")} disabled={busy} danger onClick={() => open("delete")} /> : null}

      <Dialog
        open={ask !== null}
        onOpenChange={(next) => {
          if (!next && !busy) setAsk(null);
        }}
      >
        {ask === "move" ? (
          <ActionDialog
            title={t("moveTitle", { count: ids.length })}
            description={t("moveText")}
            submitLabel={t("moveConfirm")}
            canSubmit={categoryId !== ""}
            busy={busy}
            error={error}
            onSubmit={() => run({ kind: "move", ids, categoryId: Number(categoryId) })}
          >
            <Field>
              <FieldLabel htmlFor={fieldId}>{t("category")}</FieldLabel>
              <NativeSelect
                id={fieldId}
                value={categoryId}
                onChange={(event) => setCategoryId(event.target.value)}
                className="w-full [&_select]:h-11 [&_select]:rounded-lg [&_select]:text-base"
              >
                <NativeSelectOption value="" disabled>
                  {t("categoryPick")}
                </NativeSelectOption>
                {categoryChoices(categories).map(({ group, options }) => {
                  const items = options.map((category) => (
                    <NativeSelectOption key={category.id} value={String(category.id)}>
                      {category.name_ar}
                    </NativeSelectOption>
                  ));
                  return group ? (
                    <NativeSelectOptGroup key={group.id} label={group.name_ar ?? ""}>
                      {items}
                    </NativeSelectOptGroup>
                  ) : (
                    items
                  );
                })}
              </NativeSelect>
            </Field>
          </ActionDialog>
        ) : null}
        {ask === "delete" ? (
          <ActionDialog
            title={t("deleteTitle", { count: ids.length })}
            description={t("deleteText")}
            submitLabel={t("deleteConfirm")}
            destructive
            busy={busy}
            error={error}
            onSubmit={() => run({ kind: "delete", ids })}
          />
        ) : null}
      </Dialog>
    </div>
  );
}

function BarButton({
  icon: Icon,
  label,
  danger = false,
  disabled,
  onClick,
}: {
  icon: typeof Eye;
  label: string;
  danger?: boolean;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      disabled={disabled}
      onClick={onClick}
      className={
        danger
          ? "h-9 gap-1.5 rounded-lg px-3 text-red hover:bg-navy-2 hover:text-red"
          : "h-9 gap-1.5 rounded-lg px-3 text-white hover:bg-navy-2 hover:text-white"
      }
    >
      <Icon className="size-4" aria-hidden />
      {label}
    </Button>
  );
}
