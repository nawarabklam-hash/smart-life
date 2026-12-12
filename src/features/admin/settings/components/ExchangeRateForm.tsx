"use client";

import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { Coins, LoaderCircle, RefreshCw, TriangleAlert } from "lucide-react";
import { formInputClass } from "@/components/admin/FormParts";
import { Button } from "@/components/admin/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/admin/ui/field";
import { Input } from "@/components/admin/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/admin/ui/radio-group";
import { ApiError } from "@/lib/api/errors";
import { formatDateTime, formatRate } from "@/lib/format";
import { useRefreshExchangeRate, useSaveExchangeRate } from "../hooks";
import { exchangeFormSchema, exchangeFormToInput, exchangeToForm, type ExchangeForm, type ExchangeRateSettings } from "../schemas";
import { SettingsCard, failureStatus, useFieldMessage, type SaveStatus } from "./SettingsCard";

const modes = ["auto", "manual"] as const;

/**
 * The dollar to Syrian pound rate (FX1): the rate in use now and where it came from, the last SP Today
 * reading, and the mode: automatic from SP Today with an optional margin, or a rate typed by hand.
 * "Read SP Today now" refreshes it at once; a 502 keeps the current rate and shows the server's message.
 */
export function ExchangeRateForm({ exchange }: { exchange: ExchangeRateSettings }) {
  const t = useTranslations("Settings");
  const router = useRouter();
  const ids = useId();
  const save = useSaveExchangeRate();
  const refresh = useRefreshExchangeRate();
  const [status, setStatus] = useState<SaveStatus>();
  const [refreshing, startRefresh] = useTransition();
  const fieldMessage = useFieldMessage();
  const form = useForm<ExchangeForm>({ resolver: zodResolver(exchangeFormSchema), defaultValues: exchangeToForm(exchange) });
  const mode = useWatch({ control: form.control, name: "mode" });
  const errors = form.formState.errors;
  const busy = save.isPending || refresh.isPending || refreshing;

  const submit = form.handleSubmit((values) => {
    setStatus(undefined);
    save.mutate(exchangeFormToInput(values), {
      onSuccess: (saved) => {
        form.reset(exchangeToForm(saved));
        setStatus({ kind: "saved" });
        startRefresh(() => router.refresh());
      },
      onError: (failure) =>
        setStatus(
          failureStatus(failure, t("common.error"), (field, message) => {
            if (field !== "mode" && field !== "margin_pct" && field !== "manual_rate") return false;
            form.setError(field, { type: "server", message });
            return true;
          }),
        ),
    });
  });

  function readNow() {
    setStatus(undefined);
    refresh.mutate(undefined, {
      onSuccess: () => startRefresh(() => router.refresh()),
      onError: (failure) => {
        const apiError = failure instanceof ApiError ? failure : new ApiError(0, null);
        setStatus({ kind: "error", text: apiError.message || t("common.error") });
      },
    });
  }

  const number = (field: "margin_pct" | "manual_rate", hint: string) => {
    const error = fieldMessage(errors[field]);
    return (
      <Field data-invalid={!!error}>
        <FieldLabel htmlFor={`${ids}-${field}`}>{t(`exchange.${field}`)}</FieldLabel>
        <Input
          placeholder={t(`exchange.placeholder.${field}` as Parameters<typeof t>[0])}
          id={`${ids}-${field}`}
          dir="ltr"
          inputMode="decimal"
          autoComplete="off"
          className={`${formInputClass} font-latin tabular-nums sm:max-w-48`}
          aria-invalid={!!error}
          {...form.register(field)}
        />
        <FieldDescription>{hint}</FieldDescription>
        <FieldError errors={error} />
      </Field>
    );
  };

  return (
    <SettingsCard
      id="exchange-rate"
      title={t("sections.exchange")}
      hint={t("exchange.hint")}
      icon={Coins}
      busy={busy}
      status={status}
      onSubmit={() => void submit()}
      actions={
        <Button type="button" variant="outline" className="h-11 gap-1.5 rounded-lg px-4" disabled={busy} onClick={readNow}>
          {refresh.isPending ? <LoaderCircle className="size-4.5 animate-spin" aria-hidden /> : <RefreshCw className="size-4" aria-hidden />}
          {refresh.isPending ? t("exchange.refreshing") : t("exchange.refresh")}
        </Button>
      }
    >
      <div className="grid gap-1 rounded-lg bg-muted/60 px-4 py-3">
        <p className="text-sm text-soft-foreground">{t("exchange.current")}</p>
        {exchange.rate ? (
          <p className="flex flex-wrap items-baseline gap-x-2">
            <span dir="ltr" className="font-latin text-2xl font-bold tabular-nums">
              {formatRate(exchange.rate)}
            </span>
            <span className="text-sm">{t("exchange.perDollar")}</span>
            {exchange.source ? <span className="text-sm text-soft-foreground">· {t(`exchange.source.${exchange.source}`)}</span> : null}
            {exchange.updated_at ? (
              <span className="text-sm text-soft-foreground">· {t("exchange.updated", { date: formatDateTime(exchange.updated_at) })}</span>
            ) : null}
          </p>
        ) : (
          <p className="font-medium">{t("exchange.none")}</p>
        )}
        <p className="text-sm text-soft-foreground">
          {exchange.sp_today?.rate
            ? t("exchange.spToday", {
                rate: formatRate(exchange.sp_today.rate),
                date: exchange.sp_today.checked_at ? formatDateTime(exchange.sp_today.checked_at) : "—",
              })
            : t("exchange.spTodayNone")}
        </p>
      </div>

      {exchange.is_stale ? (
        <p role="alert" className="flex items-start gap-2 rounded-lg bg-warning-soft px-3 py-2.5 text-sm/6 font-medium text-warning">
          <TriangleAlert className="mt-0.5 size-4.5 shrink-0" aria-hidden />
          {t("exchange.stale")}
        </p>
      ) : null}

      <Field>
        <FieldLabel id={`${ids}-mode`}>{t("exchange.mode")}</FieldLabel>
        <Controller
          control={form.control}
          name="mode"
          render={({ field }) => (
            <RadioGroup
              value={field.value}
              onValueChange={(value) => {
                if (value === "auto" || value === "manual") field.onChange(value);
              }}
              aria-labelledby={`${ids}-mode`}
              className="grid gap-2 sm:grid-cols-2"
            >
              {modes.map((value) => (
                <label
                  key={value}
                  className="flex cursor-pointer items-start gap-3 rounded-lg p-3 ring-1 ring-foreground/10 has-data-checked:bg-primary/5 has-data-checked:ring-primary"
                >
                  <RadioGroupItem value={value} className="mt-1" />
                  <span className="grid gap-0.5">
                    <span className="text-[0.9375rem] font-medium">{t(`exchange.${value}`)}</span>
                    <span className="text-sm text-soft-foreground">{t(`exchange.${value}Hint`)}</span>
                  </span>
                </label>
              ))}
            </RadioGroup>
          )}
        />
      </Field>

      {mode === "auto" ? number("margin_pct", t("exchange.marginHint")) : number("manual_rate", t("exchange.manualRateHint"))}
    </SettingsCard>
  );
}
