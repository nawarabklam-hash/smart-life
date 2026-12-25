"use client";

import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { Truck } from "lucide-react";
import { z } from "zod";
import { formInputClass, Suffix } from "@/components/admin/FormParts";
import { GroupHead } from "@/components/admin/GroupHead";
import { Button } from "@/components/admin/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/admin/ui/field";
import { Input } from "@/components/admin/ui/input";
import { adoptSaved } from "@/lib/adopt-saved";
import { ApiError } from "@/lib/api/errors";
import { cn } from "@/lib/utils";
import { useGovernorateFee } from "../hooks";
import type { AdminGovernorate } from "../schemas";

const money = /^\d{1,6}(\.\d{1,2})?$/;
const days = z.union([z.literal(""), z.string().regex(/^\d{1,2}$/, "days")]);

const schema = z
  .object({ fee: z.union([z.literal(""), z.string().trim().regex(money, "fee")]), min: days, max: days })
  .refine((v) => v.min === "" || v.max === "" || Number(v.min) <= Number(v.max), { path: ["max"], message: "daysOrder" });
type FeeForm = z.infer<typeof schema>;

const toForm = (g: AdminGovernorate): FeeForm => ({
  fee: g.delivery_fee ?? "",
  min: g.delivery_days_min == null ? "" : String(g.delivery_days_min),
  max: g.delivery_days_max == null ? "" : String(g.delivery_days_max),
});

/**
 * A governorate's delivery fee and time (REQ13 16), owner's design: the fee in dollars ("0" is free,
 * empty is "not set": the customer is told it is agreed by phone), and the days from / to. The fee is
 * the server's to apply to orders; here it is only typed and saved.
 */
export function DeliveryFeeCard({ governorate }: { governorate: AdminGovernorate }) {
  const t = useTranslations("Locations.fee");
  const router = useRouter();
  const ids = useId();
  const save = useGovernorateFee(governorate.id);
  const [refreshing, startRefresh] = useTransition();
  const [status, setStatus] = useState<{ kind: "saved" | "error"; text: string }>();
  const form = useForm<FeeForm>({ resolver: zodResolver(schema), defaultValues: toForm(governorate) });
  const errors = form.formState.errors;
  const busy = save.isPending || refreshing;

  const message = (field: keyof FeeForm) => {
    const error = errors[field];
    if (!error?.message) return undefined;
    return [{ message: error.type === "server" ? error.message : t(`error.${error.message}` as Parameters<typeof t>[0]) }];
  };

  const submit = form.handleSubmit((values) => {
    setStatus(undefined);
    const sent = structuredClone(form.getValues());
    save.mutate(
      {
        delivery_fee: values.fee === "" ? null : values.fee,
        delivery_days_min: values.min === "" ? null : Number(values.min),
        delivery_days_max: values.max === "" ? null : Number(values.max),
      },
      {
        onSuccess: (saved) => {
          adoptSaved(form, toForm(saved), sent);
          setStatus({ kind: "saved", text: t("saved") });
          startRefresh(() => router.refresh());
        },
        onError: (failure) => {
          const apiError = failure instanceof ApiError ? failure : new ApiError(0, null);
          const map = { delivery_fee: "fee", delivery_days_min: "min", delivery_days_max: "max" } as const;
          let placed = false;
          for (const [field, messages] of Object.entries(apiError.fieldErrors)) {
            const target = map[field as keyof typeof map];
            if (target && messages[0]) {
              form.setError(target, { type: "server", message: messages[0] });
              placed = true;
            }
          }
          if (!placed) setStatus({ kind: "error", text: apiError.message || t("error.generic") });
        },
      },
    );
  });

  const number = (field: "min" | "max") => (
    <Field data-invalid={!!message(field)}>
      <FieldLabel htmlFor={`${ids}-${field}`}>{t(field)}</FieldLabel>
      <Input
        id={`${ids}-${field}`}
        dir="ltr"
        inputMode="numeric"
        autoComplete="off"
        maxLength={2}
        placeholder={t(`placeholder.${field}`)}
        className={cn(formInputClass, "ph-arabic font-latin")}
        aria-invalid={!!message(field)}
        {...form.register(field)}
      />
      <FieldError errors={message(field)} />
    </Field>
  );

  return (
    <form noValidate onSubmit={(event) => void submit(event)} className="grid gap-4 rounded-xl border border-line bg-card p-4 sm:p-5">
      <GroupHead icon={Truck} title={t("title")} hint={t("hint")} />
      <Field data-invalid={!!message("fee")}>
        <FieldLabel htmlFor={`${ids}-fee`}>{t("fee")}</FieldLabel>
        <div className="flex flex-wrap items-center gap-2">
          <Suffix suffix="$">
            <Input
              id={`${ids}-fee`}
              dir="ltr"
              inputMode="decimal"
              autoComplete="off"
              placeholder={t("placeholder.fee")}
              className={cn(formInputClass, "ph-arabic px-9 font-latin sm:max-w-44")}
              aria-invalid={!!message("fee")}
              {...form.register("fee")}
            />
          </Suffix>
          <Button type="button" variant="outline" className="h-11 rounded-lg px-3" onClick={() => form.setValue("fee", "0", { shouldDirty: true })}>
            {t("free")}
          </Button>
        </div>
        <FieldDescription>{t("feeHint")}</FieldDescription>
        <FieldError errors={message("fee")} />
      </Field>
      <div className="grid grid-cols-2 gap-4">
        {number("min")}
        {number("max")}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" className="h-11 rounded-lg px-5" loading={busy} disabled={!form.formState.isDirty && !busy}>
          {t("save")}
        </Button>
        {status && !(status.kind === "saved" && form.formState.isDirty) ? (
          <p role={status.kind === "error" ? "alert" : "status"} className={cn("text-sm font-medium", status.kind === "error" ? "text-danger" : "text-success")}>
            {status.text}
          </p>
        ) : null}
      </div>
    </form>
  );
}
