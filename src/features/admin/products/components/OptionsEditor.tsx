"use client";

import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Check, CircleCheck, LoaderCircle, Plus, SlidersHorizontal, X } from "lucide-react";
import { GroupHead } from "@/components/admin/GroupHead";
import { Button } from "@/components/admin/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/admin/ui/dialog";
import { Input } from "@/components/admin/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/admin/ui/native-select";
import { ApiError } from "@/lib/api/errors";
import { cn } from "@/lib/utils";
import { useAddOptionValue, useSetProductOptions } from "../hooks";
import { QuickOptionTypeDialog } from "./QuickOptionTypeDialog";
import type { AdminProductDetail } from "../schemas";
import { MAX_OPTION_TYPES, picksOf, samePicks, type AdminOptionType, type OptionPick } from "../variants";

type OptionValue = AdminOptionType["values"][number];
type Archived = { id: number; label_ar: string };

/**
 * The product's option types and values (SRS §6.5, §2.5): up to two types, each with the values it
 * is sold in. Saving sends them to the server, which makes every combination as a variant. Changing
 * the types themselves needs a confirmation (409 CONFIRMATION_REQUIRED lists the variants that would
 * be archived). A missing value can be added here, as the contract allows, and so can a missing type
 * (owner's request).
 */
export function OptionsEditor({
  product,
  types: serverTypes,
  bare = false,
}: {
  product: AdminProductDetail;
  types: AdminOptionType[];
  /** Inside another card (the product page's price card): no frame and no title of its own. */
  bare?: boolean;
}) {
  const t = useTranslations("Products.options");
  const router = useRouter();
  const save = useSetProductOptions(product.id);
  const savedPicks = picksOf(product);
  const [picks, setPicks] = useState<OptionPick[]>(savedPicks);
  const [source, setSource] = useState(product);
  // Types and values added here, shown before the page is refreshed.
  const [addedTypes, setAddedTypes] = useState<AdminOptionType[]>([]);
  const types = [...serverTypes, ...addedTypes.filter((type) => !serverTypes.some((s) => s.id === type.id))];
  const [added, setAdded] = useState<Record<number, OptionValue[]>>({});
  const [message, setMessage] = useState<{ kind: "error" | "saved" | "info"; text: string } | undefined>();
  const [confirm, setConfirm] = useState<Archived[] | undefined>();
  const [refreshing, startRefresh] = useTransition();
  const busy = save.isPending || refreshing;

  if (source !== product) {
    // Any refresh (a picture, a saved price) brings a new copy: start over only when its options changed.
    setSource(product);
    if (!samePicks(savedPicks, picksOf(source))) setPicks(savedPicks);
  }

  const typeById = (id: number) => types.find((type) => type.id === id);
  const valuesOf = (type: AdminOptionType) => [...type.values, ...(added[type.id] ?? []).filter((v) => !type.values.some((s) => s.id === v.id))];
  const free = types.filter((type) => !picks.some((pick) => pick.option_type_id === type.id));

  function update(index: number, change: (pick: OptionPick) => OptionPick) {
    setMessage(undefined);
    setPicks((list) => list.map((pick, i) => (i === index ? change(pick) : pick)));
  }

  function toggle(index: number, valueId: number) {
    update(index, (pick) => ({
      ...pick,
      value_ids: pick.value_ids.includes(valueId) ? pick.value_ids.filter((id) => id !== valueId) : [...pick.value_ids, valueId],
    }));
  }

  function send(confirmed: boolean) {
    setMessage(undefined);
    save.mutate(
      { option_types: picks, confirm: confirmed },
      {
        onSuccess: () =>
          startRefresh(() => {
            setConfirm(undefined);
            setMessage({ kind: "saved", text: t("saved") });
            router.refresh();
          }),
        onError: (failure) => {
          const apiError = failure instanceof ApiError ? failure : new ApiError(0, null);
          if (apiError.code === "CONFIRMATION_REQUIRED") {
            const list = apiError.details.variants_to_archive;
            setConfirm(Array.isArray(list) ? (list as Archived[]) : []);
            return;
          }
          setConfirm(undefined);
          const first = Object.values(apiError.fieldErrors)[0]?.[0];
          setMessage({ kind: "error", text: first ?? (apiError.message || t("error")) });
          if (apiError.status === 401 || apiError.status === 404) startRefresh(() => router.refresh());
        },
      },
    );
  }

  function submit() {
    if (picks.some((pick) => pick.value_ids.length === 0)) {
      setMessage({ kind: "error", text: t("pickValues") });
      return;
    }
    if (samePicks(picks, savedPicks)) {
      setMessage({ kind: "info", text: t("unchanged") });
      return;
    }
    send(false);
  }

  return (
    <section
      className={bare ? "grid gap-4" : "grid gap-4 rounded-xl border border-line bg-card p-4 sm:p-5"}
      aria-labelledby={`options-${product.id}`}
    >
      <GroupHead
        icon={SlidersHorizontal}
        id={`options-${product.id}`}
        title={t("title")}
        hint={t("hint")}
        className={bare ? "sr-only" : undefined}
      />

      {picks.length === 0 ? <p className="rounded-lg bg-muted/60 px-3 py-3 text-sm text-soft-foreground">{t("none")}</p> : null}

      {picks.map((pick, index) => {
        const type = typeById(pick.option_type_id);
        if (!type) return null;
        // A hidden value is offered only where the product already uses it (SRS §6.6, the server agrees).
        const values = valuesOf(type).filter((value) => !value.is_hidden || pick.value_ids.includes(value.id));
        return (
          <div key={type.id} className="grid gap-3 rounded-lg p-3 ring-1 ring-foreground/10">
            <div className="flex items-center justify-between gap-2">
              <p className="font-semibold">{type.name_ar}</p>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-9 rounded-lg"
                aria-label={t("removeType", { name: type.name_ar ?? "" })}
                onClick={() => {
                  setMessage(undefined);
                  setPicks((list) => list.filter((_, i) => i !== index));
                }}
              >
                <X className="size-4.5" aria-hidden />
              </Button>
            </div>
            <div className="flex flex-wrap gap-2">
              {values.map((value) => {
                const on = pick.value_ids.includes(value.id);
                return (
                  <button
                    key={value.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggle(index, value.id)}
                    className={cn(
                      "inline-flex h-10 items-center gap-2 rounded-full px-3 text-sm ring-1 transition-colors",
                      on ? "bg-primary/10 font-medium text-foreground ring-primary" : "ring-foreground/15 hover:bg-muted",
                    )}
                  >
                    {on ? <Check className="size-4 text-primary" aria-hidden /> : null}
                    {value.color_hex ? (
                      <span
                        aria-hidden
                        className="size-4 shrink-0 rounded-full ring-1 ring-foreground/20"
                        style={{ backgroundColor: value.color_hex }}
                      />
                    ) : null}
                    <bdi>{value.label || value.name_ar}</bdi>
                    {value.is_hidden ? <span className="text-xs text-soft-foreground">({t("hiddenValue")})</span> : null}
                  </button>
                );
              })}
            </div>
            <AddValue
              type={type}
              onAdded={(value) => {
                setAdded((all) => ({ ...all, [type.id]: [...(all[type.id] ?? []), value] }));
                update(index, (current) => ({ ...current, value_ids: [...current.value_ids, value.id] }));
              }}
            />
          </div>
        );
      })}

      {picks.length < MAX_OPTION_TYPES ? (
        <div className="flex flex-wrap gap-2">
          {free.length ? (
            <label className="min-w-0 flex-1 sm:flex-none">
              <span className="sr-only">{t("addType")}</span>
              <NativeSelect
                value=""
                onChange={(event) => {
                  const id = Number(event.target.value);
                  if (!id) return;
                  setMessage(undefined);
                  setPicks((list) => [...list, { option_type_id: id, value_ids: [] }]);
                }}
                className="w-full sm:w-64 [&_select]:h-11 [&_select]:rounded-lg [&_select]:text-base"
              >
                <NativeSelectOption value="">+ {t("addType")}</NativeSelectOption>
                {free.map((type) => (
                  <NativeSelectOption key={type.id} value={String(type.id)}>
                    {type.name_ar}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </label>
          ) : null}
          <QuickOptionTypeDialog
            onCreated={(type) => {
              setMessage(undefined);
              setAddedTypes((list) => [...list, { ...type, values: type.values ?? [] }]);
              setPicks((list) => [...list, { option_type_id: type.id, value_ids: [] }]);
            }}
          />
        </div>
      ) : null}

      {message ? (
        <p
          role={message.kind === "error" ? "alert" : "status"}
          className={cn(
            "flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm/6",
            message.kind === "error" && "bg-destructive/10 text-destructive",
            message.kind === "saved" && "bg-success-soft font-medium text-success",
            message.kind === "info" && "bg-muted text-soft-foreground",
          )}
        >
          {message.kind === "saved" ? <CircleCheck className="size-4.5 shrink-0" aria-hidden /> : null}
          {message.text}
        </p>
      ) : null}

      <div className="flex justify-end">
        <Button type="button" disabled={busy} onClick={submit} className="h-11 w-full rounded-lg px-5 sm:w-auto">
          {busy && !confirm ? <LoaderCircle className="size-4.5 animate-spin" aria-hidden /> : null}
          {busy && !confirm ? t("saving") : t("save")}
        </Button>
      </div>

      <Dialog
        open={confirm !== undefined}
        onOpenChange={(open) => {
          if (!open && !busy) setConfirm(undefined);
        }}
      >
        <DialogContent className="gap-5 sm:max-w-md" showCloseButton={false}>
          <DialogHeader>
            <DialogTitle className="text-lg/7 font-semibold">{t("confirm.title")}</DialogTitle>
            <DialogDescription className="text-sm/6 text-soft-foreground">
              {confirm?.length ? t("confirm.text") : t("confirm.textNone")}
            </DialogDescription>
          </DialogHeader>
          {confirm?.length ? (
            <ul className="max-h-48 list-disc overflow-y-auto ps-5 text-sm/6">
              {confirm.map((variant) => (
                <li key={variant.id}>{variant.label_ar}</li>
              ))}
            </ul>
          ) : null}
          <DialogFooter>
            <Button type="button" variant="outline" className="h-11 rounded-lg px-4" disabled={busy} onClick={() => setConfirm(undefined)}>
              {t("confirm.back")}
            </Button>
            <Button type="button" className="h-11 rounded-lg px-5" disabled={busy} onClick={() => send(true)}>
              {busy ? <LoaderCircle className="size-4.5 animate-spin" aria-hidden /> : null}
              {busy ? t("saving") : t("confirm.confirm")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}

/** A new value for a type, from the product (name, and a colour for a colour type). */
function AddValue({ type, onAdded }: { type: AdminOptionType; onAdded: (value: OptionValue) => void }) {
  const t = useTranslations("Products.options");
  const ids = useId();
  const add = useAddOptionValue(type.id);
  const swatch = type.display === "swatch";
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [color, setColor] = useState("#000000");
  const [error, setError] = useState<string | undefined>();

  if (!open) {
    return (
      <Button type="button" variant="ghost" className="h-9 w-fit gap-1.5 rounded-lg px-2 text-primary" onClick={() => setOpen(true)}>
        <Plus className="size-4" aria-hidden />
        {t("addValue")}
      </Button>
    );
  }

  function submit() {
    setError(undefined);
    if (name.trim() === "") return;
    add.mutate(
      { name_ar: name.trim(), ...(swatch ? { color_hex: color.toUpperCase() } : {}) },
      {
        onSuccess: (value) => {
          onAdded(value);
          setName("");
          setOpen(false);
        },
        onError: (failure) => {
          const apiError = failure instanceof ApiError ? failure : new ApiError(0, null);
          setError(Object.values(apiError.fieldErrors)[0]?.[0] ?? (apiError.message || t("addValueError")));
        },
      },
    );
  }

  return (
    <div className="grid gap-1.5">
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor={`${ids}-name`} className="sr-only">
          {t("newValueName")}
        </label>
        <Input
          id={`${ids}-name`}
          value={name}
          autoFocus
          maxLength={60}
          placeholder={type.unit ? t("newValueNumber", { unit: type.unit }) : t("newValueName")}
          inputMode={type.unit ? "decimal" : undefined}
          dir={type.unit ? "ltr" : undefined}
          onChange={(event) => setName(event.target.value)}
          onKeyDown={(event) => {
            // Enter adds the value; it must not submit any outer form.
            if (event.key === "Enter") {
              event.preventDefault();
              submit();
            }
          }}
          className="h-10 min-w-0 flex-1 basis-40 rounded-lg text-base md:text-base"
        />
        {swatch ? (
          <input
            type="color"
            aria-label={t("newValueColor")}
            value={color}
            onChange={(event) => setColor(event.target.value)}
            className="h-10 w-12 shrink-0 cursor-pointer rounded-lg border bg-card p-1"
          />
        ) : null}
        <Button type="button" className="h-10 rounded-lg px-4" disabled={add.isPending || name.trim() === ""} onClick={submit}>
          {add.isPending ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : null}
          {t("addValueButton")}
        </Button>
        <Button type="button" variant="ghost" size="icon" className="size-10 rounded-lg" aria-label={t("confirm.back")} onClick={() => setOpen(false)}>
          <X className="size-4.5" aria-hidden />
        </Button>
      </div>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
