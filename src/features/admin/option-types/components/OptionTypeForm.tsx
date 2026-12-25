"use client";

import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { CircleCheck, ListChecks, LoaderCircle, Palette, Ruler, SwatchBook, TriangleAlert } from "lucide-react";
import { ActionDialog } from "@/components/admin/ActionDialog";
import { FormGroup, formInputClass, SwitchRow } from "@/components/admin/FormParts";
import { Button } from "@/components/admin/ui/button";
import { Dialog } from "@/components/admin/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/admin/ui/field";
import { Input } from "@/components/admin/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/admin/ui/radio-group";
import { ApiError } from "@/lib/api/errors";
import { cn } from "@/lib/utils";
import { useCreateOptionValue, useRemoveOptionValue, useSaveOptionType, useSortOptionValues } from "../hooks";
import {
  emptyTypeForm,
  isTypeFormField,
  optionDisplays,
  typeFormSchema,
  typeFormToInput,
  typeToForm,
  valueToChip,
  type AdminOptionType,
  type AdminOptionValue,
  type Chip,
  type TypeForm as FormValues,
  type TypeFormField,
} from "../schemas";
import { StorePreview } from "./StorePreview";
import { ValueChips } from "./ValueChips";
import { ValueDialog } from "./ValueDialog";

/**
 * Create or edit an option type (SRS §6.6, owner's design): names, how its values show in the store
 * with a live preview, and the values as chips, in one form.
 * - New type: the values wait in a queue; "create" sends the type, then each value in order. If a
 *   value fails, the type's page opens with a notice (the type itself exists by then).
 * - Saved type: names and display are saved with the save bar (PATCH, changed fields only); the values
 *   are saved at once (add, reorder, remove), as the product images are.
 * Switching to colours while a value has no colour is refused by the server (422 under display).
 */
export function OptionTypeForm({ type, canDelete = false }: { type?: AdminOptionType; canDelete?: boolean }) {
  const t = useTranslations("OptionTypes.form");
  const tDisplay = useTranslations("OptionTypes.display");
  const tChips = useTranslations("OptionTypes.chips");
  const router = useRouter();
  const save = useSaveOptionType(type?.id);
  const createValue = useCreateOptionValue();
  const sortValues = useSortOptionValues(type?.id ?? 0);
  const removeValue = useRemoveOptionValue(type?.id ?? 0);
  const ids = useId();
  const [serverMessage, setServerMessage] = useState<string | undefined>();
  const [valuesMessage, setValuesMessage] = useState<string | undefined>();
  const [saved, setSaved] = useState(false);
  const [refreshing, startRefresh] = useTransition();

  // The chips: a saved type's values (following the server after each refresh), or the new type's queue.
  const [chips, setChips] = useState<Chip[]>(() => (type?.values ?? []).map(valueToChip));
  const [source, setSource] = useState(type?.values);
  if (type && source !== type.values) {
    setSource(type.values);
    setChips(type.values.map(valueToChip));
  }
  const [nextQueueId, setNextQueueId] = useState(-1);
  const [removing, setRemoving] = useState<Chip | null>(null);
  const [removeError, setRemoveError] = useState<string | undefined>();
  const [editing, setEditing] = useState<AdminOptionValue | undefined>();
  const [editOpen, setEditOpen] = useState(false);

  const initial = type ? typeToForm(type) : emptyTypeForm;
  const form = useForm<FormValues>({
    resolver: zodResolver(typeFormSchema),
    defaultValues: initial,
  });
  const [display, nameAr, unit] = useWatch({
    control: form.control,
    name: ["display", "name_ar", "unit"],
  });
  const hasUnit = unit.trim() !== "";
  const needsFix = chips.filter((chip) => chip.needs_fix).length;
  const swatch = display === "swatch";
  const busy = save.isPending || createValue.isPending || refreshing;
  const dirty = form.formState.isDirty;
  const showSaved = saved && !dirty; // typing again after a save: "unsaved", not "saved"
  const missingColors = swatch ? chips.filter((chip) => !chip.color_hex).length : 0;

  const message = (field: TypeFormField) => {
    const error = form.formState.errors[field];
    if (!error?.message) return undefined;
    return [
      {
        message: error.type === "server" ? error.message : t(`error.${error.message}` as Parameters<typeof t>[0]),
      },
    ];
  };
  const id = (field: TypeFormField) => `${ids}-${field}`;

  const apiErrorOf = (failure: Error) => (failure instanceof ApiError ? failure : new ApiError(0, null));
  /** A value's 422 (its name or colour), else the server's message. */
  const valueFailure = (failure: Error) => {
    const apiError = apiErrorOf(failure);
    const fields = apiError.fieldErrors;
    return fields.name_ar?.[0] ?? fields.color_hex?.[0] ?? (apiError.message || t("error.generic"));
  };

  async function addChip(name: string, color: string | null): Promise<string | undefined> {
    setValuesMessage(undefined);
    if (!type) {
      setChips((current) => [
        ...current,
        {
          id: nextQueueId,
          name_ar: name,
          label: name,
          needs_fix: false,
          color_hex: color,
          is_hidden: false,
          products_count: 0,
        },
      ]);
      setNextQueueId((value) => value - 1);
      return undefined;
    }
    try {
      const created = await createValue.mutateAsync({
        typeId: type.id,
        input: { name_ar: name, ...(color ? { color_hex: color } : {}) },
      });
      setChips((current) => [...current, valueToChip(created)]);
      startRefresh(() => router.refresh());
      return undefined;
    } catch (failure) {
      const apiError = apiErrorOf(failure as Error);
      if (apiError.status === 401 || apiError.status === 404) startRefresh(() => router.refresh());
      return valueFailure(failure as Error);
    }
  }

  function reorderChips(order: number[]) {
    const before = chips;
    setChips(order.map((chipId) => chips.find((chip) => chip.id === chipId)).filter((chip) => chip !== undefined));
    if (!type) return;
    setValuesMessage(undefined);
    sortValues.mutate(order, {
      onError: (failure) => {
        setChips(before);
        const apiError = apiErrorOf(failure);
        setValuesMessage(apiError.message || tChips("sortError"));
        if (apiError.status === 401) startRefresh(() => router.refresh());
      },
    });
  }

  function askRemove(chip: Chip) {
    if (!type) {
      setChips((current) => current.filter((item) => item.id !== chip.id));
      return;
    }
    setRemoveError(undefined);
    setRemoving(chip);
  }

  function confirmRemove() {
    if (!removing) return;
    const chip = removing;
    const hide = chip.products_count > 0;
    setRemoveError(undefined);
    removeValue.mutate(
      { valueId: chip.id, hide },
      {
        onSuccess: () => {
          setChips((current) =>
            hide
              ? current.map((item) => (item.id === chip.id ? { ...item, is_hidden: true } : item))
              : current.filter((item) => item.id !== chip.id),
          );
          setRemoving(null);
          startRefresh(() => router.refresh());
        },
        onError: (failure) => {
          const apiError = apiErrorOf(failure);
          setRemoveError(apiError.message || t("error.generic"));
          if (apiError.status === 401 || apiError.status === 404) startRefresh(() => router.refresh());
        },
      },
    );
  }

  /** After a new type is created: its queued values, one by one in their order. */
  async function sendQueue(typeId: number): Promise<boolean> {
    for (const chip of chips) {
      try {
        await createValue.mutateAsync({
          typeId,
          input: {
            name_ar: chip.name_ar,
            ...(chip.color_hex ? { color_hex: chip.color_hex } : {}),
          },
        });
      } catch {
        return false;
      }
    }
    return true;
  }

  const submit = form.handleSubmit((values) => {
    setServerMessage(undefined);
    setSaved(false);
    const fields = (Object.keys(values) as TypeFormField[]).filter((key) => !type || values[key] !== initial[key]);
    if (type && fields.length === 0) {
      setSaved(true);
      return;
    }

    save.mutate(typeFormToInput(values, fields), {
      onSuccess: async (result) => {
        if (!type) {
          const sent = await sendQueue(result.id);
          startRefresh(() => router.push(`/admin/option-types/${result.id}${sent ? "" : "?values=failed"}`));
          return;
        }
        startRefresh(() => {
          form.reset(typeToForm(result));
          setSaved(true);
          router.refresh();
        });
      },
      onError: (failure) => {
        const apiError = apiErrorOf(failure);
        // REQ14 5: switching pictures off while pictures are linked to its values (409 IN_USE).
        if (apiError.code === "IN_USE" && fields.includes("has_images")) {
          form.setError("has_images", { type: "server", message: apiError.message || t("error.generic") }, { shouldFocus: true });
          return;
        }
        let placed = false;
        for (const [field, messages] of Object.entries(apiError.fieldErrors)) {
          if (isTypeFormField(field) && messages[0]) {
            form.setError(field, { type: "server", message: messages[0] }, { shouldFocus: !placed });
            placed = true;
          }
        }
        if (placed) return;
        setServerMessage(apiError.message || t("error.generic"));
        if (apiError.status === 401 || apiError.status === 404) startRefresh(() => router.refresh());
      },
    });
  });

  const text = (field: "name_ar" | "name_en" | "unit" | "unit_en", ltr = false) => (
    <Field data-invalid={!!message(field)}>
      <FieldLabel htmlFor={id(field)}>
        {t(field)}
        {field === "name_ar" ? (
          <span aria-hidden className="text-destructive">
            {" "}
            *
          </span>
        ) : null}
      </FieldLabel>
      <Input
        placeholder={t(`placeholder.${field}` as Parameters<typeof t>[0])}
        id={id(field)}
        dir={ltr ? "ltr" : undefined}
        autoComplete="off"
        maxLength={field.startsWith("unit") ? 20 : 60}
        className={cn(formInputClass, ltr && "ph-arabic")}
        aria-invalid={!!message(field)}
        {...form.register(field)}
      />
      <FieldError errors={message(field)} />
    </Field>
  );

  const removingUsed = (removing?.products_count ?? 0) > 0;

  return (
    <>
      <form noValidate onSubmit={(event) => void submit(event)} className="grid gap-4">
        <FormGroup icon={SwatchBook} title={t("group")}>
          <div className="grid gap-4 sm:grid-cols-2">
            {text("name_ar")}
            {text("name_en", true)}
          </div>
        </FormGroup>

        <FormGroup icon={Ruler} title={t("unitGroup")} hint={t("unitHint")}>
          <div className="grid gap-4 sm:grid-cols-2">
            {text("unit")}
            {text("unit_en", true)}
          </div>
          {hasUnit ? (
            <Controller
              control={form.control}
              name="unit_spaced"
              render={({ field }) => (
                <SwitchRow
                  label={t("unit_spaced")}
                  hint={t("unitSpacedHint")}
                  on={t("spacedOn")}
                  off={t("spacedOff")}
                  checked={field.value} onChange={field.onChange} />
              )}
            />
          ) : null}
          {type && (type.unit ?? "") !== unit.trim() ? (
            <p className="flex items-start gap-2 rounded-lg bg-info-soft px-3 py-2.5 text-sm/6 text-info">
              <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
              {hasUnit ? t("unitChange") : t("unitRemove")}
            </p>
          ) : null}
        </FormGroup>

        <FormGroup icon={Palette} title={t("display")}>
          <Field data-invalid={!!message("display")}>
            <FieldLabel id={id("display")} className="sr-only">
              {t("display")}
            </FieldLabel>
            <Controller
              control={form.control}
              name="display"
              render={({ field }) => (
                <RadioGroup
                  value={field.value}
                  onValueChange={(value) => {
                    if (value !== "swatch" && value !== "button") return;
                    field.onChange(value);
                    // A new type follows the server's default (colours change the pictures) until it is set by hand.
                    if (!type && !form.getFieldState("has_images").isDirty) form.setValue("has_images", value === "swatch");
                  }}
                  aria-labelledby={id("display")}
                  className="grid gap-2 sm:grid-cols-2"
                >
                  {optionDisplays.map((value) => (
                    <label
                      key={value}
                      className="flex cursor-pointer items-start gap-3 rounded-lg p-3 ring-1 ring-input has-data-checked:bg-primary/5 has-data-checked:ring-2 has-data-checked:ring-primary"
                    >
                      <RadioGroupItem value={value} className="mt-1" />
                      <span className="grid gap-0.5">
                        <span className="text-[0.9375rem] font-medium">{tDisplay(value)}</span>
                        <span className="text-sm text-soft-foreground">{t(`displayHint.${value}`)}</span>
                      </span>
                    </label>
                  ))}
                </RadioGroup>
              )}
            />
            <FieldError errors={message("display")} />
          </Field>
          <Field data-invalid={!!message("has_images")}>
            <Controller
              control={form.control}
              name="has_images"
              render={({ field }) => (
                <SwitchRow
                  label={t("has_images")}
                  hint={t("hasImagesHint")}
                  on={t("hasImagesOn")}
                  off={t("hasImagesOff")}
                  checked={field.value}
                  onChange={(checked) => field.onChange(checked)}
                />
              )}
            />
            <FieldError errors={message("has_images")} />
          </Field>
          <StorePreview name={nameAr} display={display} chips={chips} />
        </FormGroup>

        <FormGroup icon={ListChecks} title={t("values")} hint={type ? t("valuesLive") : t("valuesQueued")}>
          {missingColors > 0 ? (
            <p className="flex items-start gap-2 rounded-lg bg-warning-soft px-3 py-2.5 text-sm/6 font-medium text-warning">
              <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
              {t("missingColors", { count: missingColors })}
            </p>
          ) : null}
          {needsFix > 0 ? (
            <p className="flex items-start gap-2 rounded-lg bg-warning-soft px-3 py-2.5 text-sm/6 font-medium text-warning">
              <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
              {t("needsFix", { count: needsFix })}
            </p>
          ) : null}
          {valuesMessage ? (
            <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2.5 text-sm/6 text-destructive">
              {valuesMessage}
            </p>
          ) : null}
          <ValueChips
            chips={chips}
            swatch={swatch}
            numeric={hasUnit && (type?.unit ?? "") === unit.trim()}
            onAdd={addChip}
            onRemove={askRemove}
            onReorder={reorderChips}
            onOpen={
              type
                ? (chip) => {
                    const value = type.values.find((item) => item.id === chip.id);
                    if (!value) return;
                    setEditing(value);
                    setEditOpen(true);
                  }
                : undefined
            }
            onColor={
              type
                ? undefined
                : (chip, color) =>
                    setChips((current) => current.map((item) => (item.id === chip.id ? { ...item, color_hex: color } : item)))
            }
            // New type: any chip. Saved: an unused one for the owner (delete), a used one not yet hidden (hide).
            canRemove={(chip) => !type || (chip.products_count > 0 ? !chip.is_hidden : canDelete)}
          />
        </FormGroup>

        {/* The save bar: stays at the bottom of the screen while scrolling (as on the other forms). */}
        <div className="sticky bottom-0 z-10">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl bg-card/95 px-4 py-3 shadow-sm ring-1 ring-foreground/10 backdrop-blur">
            <p
              role={serverMessage ? "alert" : "status"}
              className={cn(
                "flex min-w-0 flex-1 basis-48 items-center gap-2 text-sm",
                serverMessage ? "text-destructive" : showSaved ? "font-medium text-success" : "text-soft-foreground",
              )}
            >
              {serverMessage ? (
                serverMessage
              ) : showSaved ? (
                <>
                  <CircleCheck className="size-4.5 shrink-0" aria-hidden />
                  {t("saved")}
                </>
              ) : type && dirty ? (
                <>
                  <span className="size-2 shrink-0 rounded-full bg-warning" aria-hidden />
                  {t("unsaved")}
                </>
              ) : type ? (
                t("barHint")
              ) : (
                t("barHintNew", { count: chips.length })
              )}
            </p>
            <Button type="submit" disabled={busy} className="h-10 rounded-lg px-6">
              {busy ? <LoaderCircle className="size-4.5 animate-spin" aria-hidden /> : null}
              {busy ? t("saving") : type ? t("save") : t("create")}
            </Button>
          </div>
        </div>
      </form>

      {/* Outside the form: a dialog's submit must not bubble (through React) into the type's form. */}
      <Dialog open={removing !== null} onOpenChange={(next) => !next && !removeValue.isPending && setRemoving(null)}>
        {removing ? (
          <ActionDialog
            title={
              removingUsed ? tChips("usedTitle", { count: removing.products_count }) : tChips("deleteTitle", { name: removing.name_ar })
            }
            description={removingUsed ? tChips("usedText", { name: removing.name_ar }) : tChips("deleteText")}
            submitLabel={removingUsed ? tChips("hide") : tChips("delete")}
            destructive={!removingUsed}
            busy={removeValue.isPending}
            error={removeError}
            onSubmit={confirmRemove}
          />
        ) : null}
      </Dialog>

      {type ? <ValueDialog type={type} value={editing} open={editOpen} onOpenChange={setEditOpen} canDelete={canDelete} /> : null}
    </>
  );
}
