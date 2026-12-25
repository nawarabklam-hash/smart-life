"use client";

import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { CalendarRange, Check, CircleX, Gauge, Power, Shuffle, Sparkles, Target, TicketPercent } from "lucide-react";
import { DateField } from "@/components/admin/DateField";
import { FormGroup, Required, Suffix, SwitchRow, formInputClass as inputClass } from "@/components/admin/FormParts";
import { SaveBar, type SaveStatus } from "@/components/admin/SaveBar";
import { Button } from "@/components/admin/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/admin/ui/field";
import { Input } from "@/components/admin/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/admin/ui/native-select";
import { RadioGroup, RadioGroupItem } from "@/components/admin/ui/radio-group";
import { useLeaveWarning } from "@/hooks/use-leave-warning";
import { adoptSaved } from "@/lib/adopt-saved";
import { ApiError } from "@/lib/api/errors";
import { shiftDay } from "@/lib/damascus";
import { damascusDays } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useCodeAvailable, useSaveCoupon } from "../hooks";
import {
  couponFormSchema,
  couponToForm,
  emptyCouponForm,
  formFieldOf,
  formToInput,
  randomCouponCode,
  type AdminCategory,
  type Coupon,
  type CouponForm as FormValues,
  type CouponFormField,
} from "../schemas";
import { CouponSummary } from "./CouponSummary";

/**
 * Create or edit a coupon (SRS §5.3, §6.9), owner's design: the code (capitals as typed, or a random
 * one), the percentage, the period with shortcuts, the limits and the scope, switches for the yes / no
 * settings, a live one-sentence summary, and the save bar fixed at the bottom. New: POST, then the
 * coupon's own page. Edit: PATCH with only the fields that changed. A 422 shows under its field; the
 * server's message as is. The browser asks before leaving with unsaved changes.
 */
export function CouponForm({ coupon, categories }: { coupon?: Coupon; categories: AdminCategory[] }) {
  const t = useTranslations("Coupons.form");
  const router = useRouter();
  const save = useSaveCoupon(coupon?.id);
  const ids = useId();
  const [serverMessage, setServerMessage] = useState<string | undefined>();
  const [saved, setSaved] = useState(false);
  const [refreshing, startRefresh] = useTransition();

  const initial = coupon ? couponToForm(coupon) : emptyCouponForm;
  const form = useForm<FormValues>({ resolver: zodResolver(couponFormSchema), defaultValues: initial });
  const values = useWatch({ control: form.control }) as FormValues;
  const busy = save.isPending || refreshing;
  const dirty = form.formState.isDirty;
  const used = (coupon?.uses_count ?? 0) > 0;
  // A taken code says so while typing; the coupon's own saved code is not checked.
  const available = useCodeAvailable(values.code ?? "", coupon?.id, values.code?.trim().toUpperCase() !== initial.code.toUpperCase());
  useLeaveWarning(dirty && !busy);

  const message = (field: CouponFormField) => {
    const error = form.formState.errors[field];
    if (!error?.message) return undefined;
    return [{ message: error.type === "server" ? error.message : t(`error.${error.message}` as Parameters<typeof t>[0]) }];
  };
  const id = (field: CouponFormField) => `${ids}-${field}`;
  const set = (field: CouponFormField, value: string) => form.setValue(field, value, { shouldDirty: true, shouldValidate: form.formState.isSubmitted });

  const submit = form.handleSubmit((values) => {
    setServerMessage(undefined);
    setSaved(false);
    // Compared with the saved coupon itself: a field typed back to its saved value is not sent.
    const changed = new Set(
      (Object.keys(values) as CouponFormField[]).filter(
        // On edit the status is not in the form (it has its own button), so it is never sent from here.
        (key) => values[key] !== initial[key] && !(coupon && key === "is_active"),
      ),
    );
    if (coupon && changed.size === 0) {
      setSaved(true);
      return;
    }

    const sent = structuredClone(form.getValues());
    save.mutate(formToInput(values, coupon ? changed : undefined), {
      onSuccess: (result) =>
        startRefresh(() => {
          if (!coupon) {
            router.push(`/admin/coupons/${result.id}`);
            return;
          }
          adoptSaved(form, couponToForm(result), sent);
          setSaved(true);
          router.refresh();
        }),
      onError: (failure) => {
        const apiError = failure instanceof ApiError ? failure : new ApiError(0, null);
        let placed = false;
        for (const [field, messages] of Object.entries(apiError.fieldErrors)) {
          const target = formFieldOf(field);
          if (target && messages[0]) {
            form.setError(target, { type: "server", message: messages[0] }, { shouldFocus: !placed });
            placed = true;
          }
        }
        if (placed) return;
        setServerMessage(apiError.message || t("error.generic"));
        // A lost session or a deleted coupon: reloading shows the login or not-found page.
        if (apiError.status === 401 || apiError.status === 404) startRefresh(() => router.refresh());
      },
    });
  });

  const status: SaveStatus = serverMessage
    ? { kind: "error", text: serverMessage }
    : saved && !dirty
      ? { kind: "saved", text: t("saved") }
      : undefined;

  // The code is shown and kept in capitals as it is typed (the server stores it so), cursor kept in place.
  const code = form.register("code");

  // Period shortcuts count from the start day, or from today (Damascus) without one.
  const base = values.starts_on || damascusDays().day;
  const shortcuts = [
    { key: "week", end: shiftDay(base, { days: 6 }) },
    { key: "month", end: shiftDay(base, { months: 1, days: -1 }) },
    { key: "noEnd", end: "" },
  ] as const;

  const categoryName = categories
    .flatMap((parent) => [parent, ...(parent.children ?? [])])
    .find((category) => String(category.id) === values.category_id)?.name_ar;

  return (
    <form noValidate onSubmit={(event) => void submit(event)} className="grid gap-4">
      {used ? <p className="rounded-lg bg-muted px-3 py-2.5 text-sm/6 text-soft-foreground">{t("usedHint")}</p> : null}

      <FormGroup icon={TicketPercent} title={t("group.coupon")}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field data-invalid={!!message("code")}>
            <FieldLabel htmlFor={id("code")}>
              {t("code")}
              <Required />
            </FieldLabel>
            <div className="flex gap-2">
              <Input
                placeholder="RAMADAN10"
                id={id("code")}
                dir="ltr"
                autoCapitalize="characters"
                autoComplete="off"
                spellCheck={false}
                maxLength={40}
                className={cn(inputClass, "min-w-0 flex-1 font-mono uppercase placeholder:normal-case")}
                aria-invalid={!!message("code")}
                aria-required
                {...code}
                onChange={(event) => {
                  const input = event.target;
                  const start = input.selectionStart;
                  const end = input.selectionEnd;
                  input.value = input.value.toUpperCase();
                  input.setSelectionRange(start, end);
                  void code.onChange(event);
                }}
              />
              <Button
                type="button"
                variant="outline"
                className="h-11 shrink-0 gap-1.5 rounded-lg px-3"
                onClick={() => set("code", randomCouponCode())}
              >
                <Shuffle className="size-4" aria-hidden />
                {t("generate")}
              </Button>
            </div>
            {available === false && !message("code") ? (
              <p role="status" className="flex items-center gap-1.5 text-sm font-medium text-danger">
                <CircleX className="size-4 shrink-0" aria-hidden />
                {t("codeTaken")}
              </p>
            ) : available === true && !message("code") ? (
              <p role="status" className="flex items-center gap-1.5 text-sm font-medium text-success">
                <Check className="size-4 shrink-0" aria-hidden />
                {t("codeFree")}
              </p>
            ) : (
              <FieldDescription>{t("codeHint")}</FieldDescription>
            )}
            <FieldError errors={message("code")} />
          </Field>
          <Field>
            <FieldLabel id={id("type")}>{t("type")}</FieldLabel>
            <Controller
              control={form.control}
              name="type"
              render={({ field }) => (
                <div role="radiogroup" aria-labelledby={id("type")} className="grid h-11 grid-cols-2 gap-1 rounded-lg bg-muted p-1">
                  {(["pct", "fixed"] as const).map((value) => (
                    <button
                      key={value}
                      type="button"
                      role="radio"
                      aria-checked={field.value === value}
                      disabled={used}
                      onClick={() => field.onChange(value)}
                      className={cn(
                        "rounded-md text-sm font-medium transition-colors duration-200 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:opacity-60",
                        field.value === value ? "bg-sec-btn text-white" : "text-chip-ink hover:bg-card",
                      )}
                    >
                      {t(`typeName.${value}`)}
                    </button>
                  ))}
                </div>
              )}
            />
          </Field>
        </div>
        {values.type === "fixed" ? (
          <Field data-invalid={!!message("amount")}>
            <FieldLabel htmlFor={id("amount")}>
              {t("amount")}
              <Required />
            </FieldLabel>
            <Suffix suffix="$">
              <Input
                placeholder={t("placeholder.amount")}
                id={id("amount")}
                dir="ltr"
                inputMode="decimal"
                autoComplete="off"
                className={cn(inputClass, "ph-arabic px-9 font-latin sm:max-w-60")}
                aria-invalid={!!message("amount")}
                aria-required
                {...form.register("amount")}
              />
            </Suffix>
            <FieldDescription>{t("amountHint")}</FieldDescription>
            <FieldError errors={message("amount")} />
          </Field>
        ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field data-invalid={!!message("pct")}>
            <FieldLabel htmlFor={id("pct")}>
              {t("pct")}
              <Required />
            </FieldLabel>
            <Suffix suffix="%">
              <Input
                placeholder={t("placeholder.pct")}
                id={id("pct")}
                dir="ltr"
                inputMode="decimal"
                autoComplete="off"
                className={cn(inputClass, "ph-arabic px-9 font-latin")}
                aria-invalid={!!message("pct")}
                aria-required
                {...form.register("pct")}
              />
            </Suffix>
            <FieldDescription>{t("pctHint")}</FieldDescription>
            <FieldError errors={message("pct")} />
          </Field>
          <Field data-invalid={!!message("max_discount")}>
            <FieldLabel htmlFor={id("max_discount")}>{t("maxDiscount")}</FieldLabel>
            <Suffix suffix="$">
              <Input
                placeholder={t("placeholder.max_discount")}
                id={id("max_discount")}
                dir="ltr"
                inputMode="decimal"
                autoComplete="off"
                className={cn(inputClass, "ph-arabic px-9 font-latin")}
                aria-invalid={!!message("max_discount")}
                {...form.register("max_discount")}
              />
            </Suffix>
            <FieldDescription>{t("maxDiscountHint")}</FieldDescription>
            <FieldError errors={message("max_discount")} />
          </Field>
        </div>
        )}
      </FormGroup>

      <FormGroup icon={CalendarRange} title={t("group.period")} hint={t("periodHint")}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field data-invalid={!!message("starts_on")}>
            <FieldLabel htmlFor={id("starts_on")}>{t("startsOn")}</FieldLabel>
            <Controller
              control={form.control}
              name="starts_on"
              render={({ field }) => (
                <DateField id={id("starts_on")} value={field.value} onChange={field.onChange} invalid={!!message("starts_on")} />
              )}
            />
            <FieldError errors={message("starts_on")} />
          </Field>
          <Field data-invalid={!!message("ends_on")}>
            <FieldLabel htmlFor={id("ends_on")}>{t("endsOn")}</FieldLabel>
            <Controller
              control={form.control}
              name="ends_on"
              render={({ field }) => (
                <DateField id={id("ends_on")} value={field.value} onChange={field.onChange} invalid={!!message("ends_on")} />
              )}
            />
            <div className="flex flex-wrap gap-1.5" role="group" aria-label={t("shortcuts")}>
              {shortcuts.map((shortcut) => {
                const chosen = values.ends_on === shortcut.end;
                return (
                  <button
                    key={shortcut.key}
                    type="button"
                    aria-pressed={chosen}
                    onClick={() => set("ends_on", shortcut.end)}
                    className={cn(
                      "h-8 rounded-full px-3 text-sm font-medium ring-1 transition-colors duration-200 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
                      chosen ? "bg-brand-soft text-brand-ink ring-primary/40" : "bg-card text-foreground ring-foreground/15 hover:bg-muted",
                    )}
                  >
                    {t(`shortcut.${shortcut.key}`)}
                  </button>
                );
              })}
            </div>
            <FieldError errors={message("ends_on")} />
          </Field>
        </div>
      </FormGroup>

      <FormGroup icon={Gauge} title={t("group.limits")}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field data-invalid={!!message("max_uses")}>
            <FieldLabel htmlFor={id("max_uses")}>{t("maxUses")}</FieldLabel>
            <Input
              placeholder={t("placeholder.max_uses")}
              id={id("max_uses")}
              dir="ltr"
              inputMode="numeric"
              autoComplete="off"
              className={cn(inputClass, "ph-arabic font-latin")}
              aria-invalid={!!message("max_uses")}
              {...form.register("max_uses")}
            />
            <FieldDescription>{t("emptyNoLimit")}</FieldDescription>
            <FieldError errors={message("max_uses")} />
          </Field>
          <Field data-invalid={!!message("min_subtotal")}>
            <FieldLabel htmlFor={id("min_subtotal")}>{t("minSubtotal")}</FieldLabel>
            <Suffix suffix="$">
              <Input
                placeholder={t("placeholder.min_subtotal")}
                id={id("min_subtotal")}
                dir="ltr"
                inputMode="decimal"
                autoComplete="off"
                className={cn(inputClass, "ph-arabic px-9 font-latin")}
                aria-invalid={!!message("min_subtotal")}
                {...form.register("min_subtotal")}
              />
            </Suffix>
            <FieldDescription>{t("minSubtotalHint")}</FieldDescription>
            <FieldError errors={message("min_subtotal")} />
          </Field>
        </div>
        <Controller
          control={form.control}
          name="once_per_customer"
          render={({ field }) => (
            <SwitchRow
              label={t("oncePerCustomer")}
              hint={t("oncePerCustomerHint")}
              on={t("onceOn")}
              off={t("onceOff")}
              checked={field.value}
              onChange={field.onChange}
            />
          )}
        />
        <FieldError errors={message("once_per_customer")} />
      </FormGroup>

      <FormGroup icon={Target} title={t("group.scope")}>
        <Controller
          control={form.control}
          name="scope"
          render={({ field }) => (
            <RadioGroup
              value={field.value}
              onValueChange={(value) => {
                if (value === "all" || value === "category") field.onChange(value);
              }}
              aria-label={t("group.scope")}
              className="grid gap-2 sm:grid-cols-2"
            >
              {(["all", "category"] as const).map((value) => (
                <label
                  key={value}
                  className="flex h-12 cursor-pointer items-center gap-3 rounded-lg px-3 text-base ring-1 ring-foreground/10 has-data-checked:bg-primary/5 has-data-checked:ring-2 has-data-checked:ring-primary"
                >
                  <RadioGroupItem value={value} />
                  {t(`scope.${value}`)}
                </label>
              ))}
            </RadioGroup>
          )}
        />
        {values.scope === "category" ? (
          <Field data-invalid={!!message("category_id")}>
            <FieldLabel htmlFor={id("category_id")}>
              {t("category")}
              <Required />
            </FieldLabel>
            <NativeSelect
              id={id("category_id")}
              className="w-full [&_select]:h-11 [&_select]:rounded-lg [&_select]:text-base"
              aria-invalid={!!message("category_id")}
              {...form.register("category_id")}
            >
              <NativeSelectOption value="">{t("categoryPick")}</NativeSelectOption>
              {categories.flatMap((parent) => [
                <NativeSelectOption key={parent.id} value={String(parent.id)}>
                  {parent.children?.length ? t("categoryWithChildren", { name: parent.name_ar ?? "" }) : parent.name_ar}
                </NativeSelectOption>,
                ...(parent.children ?? []).map((child) => (
                  <NativeSelectOption key={child.id} value={String(child.id)}>
                    {`— ${child.name_ar}`}
                  </NativeSelectOption>
                )),
              ])}
            </NativeSelect>
            <FieldDescription>{t("categoryHint")}</FieldDescription>
            <FieldError errors={message("category_id")} />
          </Field>
        ) : null}
        <FieldError errors={message("scope")} />
        <Controller
          control={form.control}
          name="applies_to"
          render={({ field }) => (
            <SwitchRow
              label={t("appliesTo")}
              hint={t("appliesToHint")}
              on={t("appliesAll")}
              off={t("appliesRetail")}
              checked={field.value === "all"}
              onChange={(checked) => field.onChange(checked ? "all" : "retail")}
            />
          )}
        />
        <FieldError errors={message("applies_to")} />
      </FormGroup>

      {/* New coupons only: an existing one is stopped or turned on with the button at the top of its page. */}
      {coupon ? null : (
        <FormGroup icon={Power} title={t("group.status")}>
          <Controller
            control={form.control}
            name="is_active"
            render={({ field }) => (
              <SwitchRow
                label={t("isActive")}
                hint={t("isActiveHint")}
                on={t("activeOn")}
                off={t("activeOff")}
                checked={field.value}
                onChange={field.onChange}
              />
            )}
          />
        </FormGroup>
      )}

      <section aria-live="polite" className="flex items-start gap-3 rounded-xl bg-sec-tint px-4 py-3.5">
        <Sparkles className="mt-0.5 size-5 shrink-0 text-sec-solid" aria-hidden />
        <div className="grid gap-0.5">
          <h2 className="text-sm font-semibold text-sec-text">{t("summary.title")}</h2>
          <CouponSummary values={values} categoryName={categoryName} showStatus={!coupon} />
        </div>
      </section>

      <SaveBar
        always
        dirty={dirty}
        busy={busy}
        status={status}
        onUndo={
          coupon
            ? () => {
                form.reset(initial);
                setServerMessage(undefined);
              }
            : undefined
        }
        submitLabel={busy ? t("saving") : coupon ? t("save") : t("create")}
        idleText={coupon ? undefined : t("barHintNew")}
      />
    </form>
  );
}
