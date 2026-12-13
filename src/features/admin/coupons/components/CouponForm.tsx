"use client";

import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { CircleCheck, LoaderCircle } from "lucide-react";
import { DateField } from "@/components/admin/DateField";
import { CheckRow, FormGroup, Suffix, formInputClass as inputClass } from "@/components/admin/FormParts";
import { Button } from "@/components/admin/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/admin/ui/field";
import { Input } from "@/components/admin/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/admin/ui/native-select";
import { RadioGroup, RadioGroupItem } from "@/components/admin/ui/radio-group";
import { ApiError } from "@/lib/api/errors";
import { cn } from "@/lib/utils";
import { useSaveCoupon } from "../hooks";
import {
  couponFormSchema,
  couponToForm,
  emptyCouponForm,
  formFieldOf,
  formToInput,
  type AdminCategory,
  type Coupon,
  type CouponForm as FormValues,
  type CouponFormField,
} from "../schemas";

/**
 * Create or edit a coupon (SRS §5.3, §6.9). New: POST, then the coupon's own page. Edit: PATCH with
 * only the fields that changed, then the page is refreshed from the server. A 422 shows under its
 * field; the server's message is shown as is.
 */
export function CouponForm({ coupon, categories }: { coupon?: Coupon; categories: AdminCategory[] }) {
  const t = useTranslations("Coupons.form");
  const router = useRouter();
  const save = useSaveCoupon(coupon?.id);
  const ids = useId();
  const [serverMessage, setServerMessage] = useState<string | undefined>();
  const [saved, setSaved] = useState(false);
  const [refreshing, startRefresh] = useTransition();

  const form = useForm<FormValues>({
    resolver: zodResolver(couponFormSchema),
    defaultValues: coupon ? couponToForm(coupon) : emptyCouponForm,
  });
  const scope = useWatch({ control: form.control, name: "scope" });
  const busy = save.isPending || refreshing;
  const used = (coupon?.uses_count ?? 0) > 0;

  const message = (field: CouponFormField) => {
    const error = form.formState.errors[field];
    if (!error?.message) return undefined;
    return [{ message: error.type === "server" ? error.message : t(`error.${error.message}` as Parameters<typeof t>[0]) }];
  };
  const id = (field: CouponFormField) => `${ids}-${field}`;

  const submit = form.handleSubmit((values) => {
    setServerMessage(undefined);
    setSaved(false);
    // Compared with the saved coupon itself (not the form's dirty state, which only tracks what was
    // read while rendering): a field typed back to its saved value is not sent.
    const initial = coupon ? couponToForm(coupon) : emptyCouponForm;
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

    save.mutate(formToInput(values, coupon ? changed : undefined), {
      onSuccess: (result) =>
        startRefresh(() => {
          if (!coupon) {
            router.push(`/admin/coupons/${result.id}`);
            return;
          }
          form.reset(couponToForm(result));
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

  return (
    <form noValidate onSubmit={(event) => void submit(event)} className="grid gap-4">
      {used ? (
        <p className="rounded-lg bg-muted px-3 py-2.5 text-sm/6 text-soft-foreground">{t("usedHint")}</p>
      ) : null}

      <FormGroup title={t("group.coupon")}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field data-invalid={!!message("code")}>
            <FieldLabel htmlFor={id("code")}>{t("code")}</FieldLabel>
            <Input
              placeholder={t("placeholder.code")}
              id={id("code")}
              dir="ltr"
              autoCapitalize="characters"
              autoComplete="off"
              spellCheck={false}
              maxLength={40}
              className={cn(inputClass, "font-mono uppercase")}
              aria-invalid={!!message("code")}
              {...form.register("code")}
            />
            <FieldDescription>{t("codeHint")}</FieldDescription>
            <FieldError errors={message("code")} />
          </Field>
          <Field data-invalid={!!message("pct")}>
            <FieldLabel htmlFor={id("pct")}>{t("pct")}</FieldLabel>
            <Suffix suffix="%">
              <Input
                placeholder={t("placeholder.pct")}
                id={id("pct")}
                dir="ltr"
                inputMode="decimal"
                autoComplete="off"
                className={cn(inputClass, "pe-9 font-latin")}
                aria-invalid={!!message("pct")}
                {...form.register("pct")}
              />
            </Suffix>
            <FieldDescription>{t("pctHint")}</FieldDescription>
            <FieldError errors={message("pct")} />
          </Field>
        </div>
      </FormGroup>

      <FormGroup title={t("group.period")} hint={t("periodHint")}>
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
            <FieldError errors={message("ends_on")} />
          </Field>
        </div>
      </FormGroup>

      <FormGroup title={t("group.limits")}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field data-invalid={!!message("max_uses")}>
            <FieldLabel htmlFor={id("max_uses")}>{t("maxUses")}</FieldLabel>
            <Input
              placeholder={t("placeholder.max_uses")}
              id={id("max_uses")}
              dir="ltr"
              inputMode="numeric"
              autoComplete="off"
              className={cn(inputClass, "font-latin")}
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
                className={cn(inputClass, "pe-9 font-latin")}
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
            <CheckRow label={t("oncePerCustomer")} hint={t("oncePerCustomerHint")} checked={field.value} onChange={field.onChange} />
          )}
        />
        <FieldError errors={message("once_per_customer")} />
      </FormGroup>

      <FormGroup title={t("group.scope")}>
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
                  className="flex h-12 cursor-pointer items-center gap-3 rounded-lg px-3 text-base ring-1 ring-foreground/10 has-data-checked:bg-primary/5 has-data-checked:ring-primary"
                >
                  <RadioGroupItem value={value} />
                  {t(`scope.${value}`)}
                </label>
              ))}
            </RadioGroup>
          )}
        />
        {scope === "category" ? (
          <Field data-invalid={!!message("category_id")}>
            <FieldLabel htmlFor={id("category_id")}>{t("category")}</FieldLabel>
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
      </FormGroup>

      {/* New coupons only: an existing one is stopped or turned on with the button at the top of its page. */}
      {coupon ? null : (
        <FormGroup title={t("group.status")}>
          <Controller
          control={form.control}
          name="is_active"
          render={({ field }) => (
              <CheckRow label={t("isActive")} hint={t("isActiveHint")} checked={field.value} onChange={field.onChange} />
            )}
          />
        </FormGroup>
      )}

      {serverMessage ? (
        <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2.5 text-sm/6 text-destructive">
          {serverMessage}
        </p>
      ) : null}
      {saved ? (
        <p role="status" className="flex items-center gap-2 rounded-lg bg-success-soft px-3 py-2.5 text-sm/6 font-medium text-success">
          <CircleCheck className="size-4.5 shrink-0" aria-hidden />
          {t("saved")}
        </p>
      ) : null}

      <div className="flex justify-end">
        <Button type="submit" disabled={busy} className="h-11 w-full rounded-lg px-5 text-[0.9375rem] sm:w-auto">
          {busy ? <LoaderCircle className="size-4.5 animate-spin" aria-hidden /> : null}
          {busy ? t("saving") : coupon ? t("save") : t("create")}
        </Button>
      </div>
    </form>
  );
}
