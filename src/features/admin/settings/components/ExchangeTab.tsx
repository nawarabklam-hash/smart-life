"use client";

import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { CircleX, Info, LoaderCircle, RefreshCw, TriangleAlert } from "lucide-react";
import { formInputClass } from "@/components/admin/FormParts";
import { SaveBar, type SaveStatus } from "@/components/admin/SaveBar";
import { Button } from "@/components/admin/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/admin/ui/dialog";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/admin/ui/field";
import { Input } from "@/components/admin/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/admin/ui/radio-group";
import { adoptSaved } from "@/lib/adopt-saved";
import { ApiError } from "@/lib/api/errors";
import { formatDateTime, formatRate, formatRelativeTime } from "@/lib/format";
import { useRefreshExchangeRate, useSaveExchangeRate } from "../hooks";
import {
  exchangeFormSchema,
  exchangeFormToInput,
  exchangeToForm,
  manualRateCheck,
  rejectedReading,
  type ExchangeForm,
  type RejectedReading,
  type ExchangeRateSettings,
} from "../schemas";
import { failureText, useFieldMessage } from "./field-messages";
import { PlainCard, useSettingsTab } from "./SettingsWorkspace";

const modes = ["manual", "auto"] as const;

/**
 * The exchange rate (FX1, owner's design): the rate in use and SP Today's last reading side by side,
 * a warning when a manual rate drifts from the market or gets old, and the mode with its own field.
 * "Read SP Today now" reads at once; when it fails the rate stays and the card says so.
 */
export function ExchangeTab({ exchange, now: nowIso }: { exchange: ExchangeRateSettings; now: string }) {
  const t = useTranslations("Settings");
  const router = useRouter();
  const ids = useId();
  const now = new Date(nowIso);
  const save = useSaveExchangeRate();
  const refresh = useRefreshExchangeRate();
  const [status, setStatus] = useState<SaveStatus>();
  const [readFailed, setReadFailed] = useState(false);
  const [asked, setAsked] = useState<RejectedReading | null>(null);
  const [refreshing, startRefresh] = useTransition();
  const fieldMessage = useFieldMessage();
  const form = useForm<ExchangeForm>({ resolver: zodResolver(exchangeFormSchema), defaultValues: exchangeToForm(exchange) });
  const mode = useWatch({ control: form.control, name: "mode" });
  const errors = form.formState.errors;
  const busy = save.isPending || refresh.isPending || refreshing;
  const check = manualRateCheck(exchange, now);
  const market = exchange.sp_today?.rate;

  const saveNow = () =>
    new Promise<boolean>((resolve) => {
      setStatus(undefined);
      void form.handleSubmit(
        async (values) => {
          const sent = structuredClone(form.getValues());
          try {
            const saved = await save.mutateAsync(exchangeFormToInput(values));
            adoptSaved(form, exchangeToForm(saved), sent);
            setStatus({ kind: "saved", text: t("common.saved") });
            startRefresh(() => router.refresh());
            resolve(true);
          } catch (failure) {
            const text = failureText(failure, t("common.error"), (field, message) => {
              if (field !== "mode" && field !== "margin_pct" && field !== "manual_rate" && field !== "min_rate" && field !== "max_rate") return false;
              form.setError(field, { type: "server", message });
              return true;
            });
            if (text) setStatus({ kind: "error", text });
            resolve(false);
          }
        },
        () => resolve(false),
      )();
    });

  useSettingsTab({ dirty: form.formState.isDirty, save: saveNow });

  function readNow(confirm = false) {
    setStatus(undefined);
    refresh.mutate(confirm, {
      onSuccess: () => {
        setReadFailed(false);
        setAsked(null);
        startRefresh(() => router.refresh());
      },
      onError: (failure) => {
        const apiError = failure instanceof ApiError ? failure : new ApiError(0, null);
        if (apiError.code === "EXCHANGE_RATE_REJECTED") {
          // A jump asks before applying; outside the bounds it is never applied (REQ13 30).
          const reading = rejectedReading(apiError.details);
          if (reading) {
            setAsked(reading);
            return;
          }
        }
        setAsked(null);
        if (apiError.code === "EXCHANGE_RATE_UNAVAILABLE") setReadFailed(true);
        else setStatus({ kind: "error", text: apiError.message || t("common.error") });
      },
    });
  }

  const number = (field: "margin_pct" | "manual_rate" | "min_rate" | "max_rate", hint: string) => {
    const error = fieldMessage(errors[field]);
    return (
      <Field data-invalid={!!error}>
        <FieldLabel htmlFor={`${ids}-${field}`}>{t(`exchange.${field}`)}</FieldLabel>
        <Input
          placeholder={t(`exchange.placeholder.${field}`)}
          id={`${ids}-${field}`}
          dir="ltr"
          autoComplete="off"
          className={`${formInputClass} font-latin tabular-nums sm:max-w-48`}
          inputMode={field === "margin_pct" ? "text" : "decimal"}
          aria-invalid={!!error}
          {...form.register(field)}
        />
        <FieldDescription>{hint}</FieldDescription>
        <FieldError errors={error} />
      </Field>
    );
  };

  const readButton = (
    <Button type="button" variant="outline" className="h-11 gap-1.5 rounded-lg px-4" disabled={busy} onClick={() => readNow()}>
      {refresh.isPending ? <LoaderCircle className="size-4.5 animate-spin" aria-hidden /> : <RefreshCw className="size-4" aria-hidden />}
      {refresh.isPending ? t("exchange.refreshing") : t("exchange.refresh")}
    </Button>
  );

  return (
    <form
      noValidate
      className="grid gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (!busy) void saveNow();
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <PlainCard title={t("exchange.current")}>
          {exchange.rate ? (
            <div className="grid gap-1">
              <p className="flex flex-wrap items-baseline gap-x-2">
                <span dir="ltr" className="font-latin text-[1.625rem] font-bold tabular-nums">
                  {formatRate(exchange.rate)}
                </span>
                <span className="text-sm text-soft-foreground">{t("exchange.perDollar")}</span>
              </p>
              {exchange.source && exchange.updated_at ? (
                <p className="text-sm text-soft-foreground">
                  {exchange.source === "manual"
                    ? t("exchange.manualSince", { date: formatDateTime(exchange.updated_at) })
                    : t("exchange.autoUpdated", { when: formatRelativeTime(exchange.updated_at, now, "ar") })}
                </p>
              ) : null}
            </div>
          ) : (
            <p className="font-medium">{t("exchange.none")}</p>
          )}
        </PlainCard>

        <PlainCard title={t("exchange.market")}>
          {readFailed || exchange.sp_today?.failed_at ? (
            <p role="alert" className="flex items-start gap-2 text-sm/6 font-medium text-danger">
              <TriangleAlert className="mt-1 size-4 shrink-0" aria-hidden />
              <span>
                {t("exchange.readFailed")}
                {exchange.sp_today?.failed_at ? (
                  <span className="block font-normal">{t("exchange.failedAt", { date: formatDateTime(exchange.sp_today.failed_at) })}</span>
                ) : null}
                {exchange.sp_today?.checked_at ? (
                  <span className="block font-normal text-soft-foreground">
                    {t("exchange.lastSuccess", { date: formatDateTime(exchange.sp_today.checked_at) })}
                  </span>
                ) : null}
              </span>
            </p>
          ) : market ? (
            <div className="grid gap-1">
              <p className="flex flex-wrap items-baseline gap-x-2">
                <span dir="ltr" className="font-latin text-[1.625rem] font-bold tabular-nums">
                  {formatRate(market)}
                </span>
                <span className="text-sm text-soft-foreground">{t("exchange.perDollar")}</span>
              </p>
              {exchange.sp_today?.checked_at ? (
                <p className="text-sm text-soft-foreground">{t("exchange.readAt", { date: formatDateTime(exchange.sp_today.checked_at) })}</p>
              ) : null}
            </div>
          ) : (
            <p className="text-sm text-soft-foreground">{t("exchange.spTodayNone")}</p>
          )}
        </PlainCard>
      </div>

      {exchange.rejected ? (
        <p role="alert" className="flex items-start gap-2 rounded-lg bg-danger-soft px-3 py-2.5 text-sm/6 font-medium text-danger">
          <CircleX className="mt-1 size-4 shrink-0" aria-hidden />
          {t("exchange.rejected", {
            rate: formatRate(exchange.rejected.rate),
            reason: exchange.rejected.reason,
            date: formatDateTime(exchange.rejected.at),
          })}
        </p>
      ) : null}

      {exchange.is_stale ? (
        <p role="alert" className="flex items-start gap-2 rounded-lg bg-warning-soft px-3 py-2.5 text-sm/6 font-medium text-warning">
          <TriangleAlert className="mt-1 size-4 shrink-0" aria-hidden />
          {t("exchange.stale")}
        </p>
      ) : null}

      {check && market ? (
        <div role="status" className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg bg-warning-soft px-3 py-2.5 text-sm/6 font-medium text-warning">
          <TriangleAlert className="size-4 shrink-0" aria-hidden />
          <p className="min-w-0 flex-1">
            {check.diff !== undefined && check.pct !== undefined
              ? t("exchange.drift", {
                  side: check.diff < 0 ? "lower" : "higher",
                  // Display only: how far the typed rate is from the market. Nothing is priced from it.
                  diff: formatRate(Math.abs(check.diff).toFixed(2)),
                  pct: formatRate(Math.abs(check.pct).toFixed(1)),
                })
              : null}
            {check.diff !== undefined && check.staleSince ? " " : null}
            {check.staleSince ? t("exchange.unchanged", { since: formatRelativeTime(check.staleSince, now, "ar") }) : null}
          </p>
          <Button
            type="button"
            variant="outline"
            className="h-9 rounded-lg bg-card px-3"
            onClick={() => {
              form.setValue("mode", "manual", { shouldDirty: true });
              form.setValue("manual_rate", market, { shouldDirty: true, shouldValidate: true });
            }}
          >
            {t("exchange.useMarket", { rate: formatRate(market) })}
          </Button>
        </div>
      ) : null}

      <PlainCard title={t("exchange.mode")} hint={t("exchange.hint")}>
        <div className="grid gap-4">
          <Controller
            control={form.control}
            name="mode"
            render={({ field }) => (
              <RadioGroup
                value={field.value}
                onValueChange={(value) => {
                  if (value === "auto" || value === "manual") field.onChange(value);
                }}
                aria-label={t("exchange.mode")}
                className="grid gap-2 sm:grid-cols-2"
              >
                {modes.map((value) => (
                  <label
                    key={value}
                    className="flex cursor-pointer items-start gap-3 rounded-lg p-3 ring-1 ring-line transition-colors duration-200 has-data-checked:bg-sec-tint has-data-checked:ring-2 has-data-checked:ring-sec-solid"
                  >
                    <RadioGroupItem value={value} className="mt-1" />
                    <span className="grid gap-0.5">
                      <span className="text-[0.9375rem] font-semibold">{t(`exchange.${value}`)}</span>
                      <span className="text-sm text-soft-foreground">{t(`exchange.${value}Hint`)}</span>
                    </span>
                  </label>
                ))}
              </RadioGroup>
            )}
          />

          {mode === "manual" ? (
            <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start">
              {number("manual_rate", t("exchange.manualRateHint"))}
              <div className="sm:pt-7">{readButton}</div>
            </div>
          ) : (
            <div className="grid gap-4">
              <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start">
                {number("margin_pct", t("exchange.marginHint"))}
                <div className="sm:pt-7">{readButton}</div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                {number("min_rate", t("exchange.minHint"))}
                {number("max_rate", t("exchange.maxHint"))}
              </div>
            </div>
          )}
        </div>
      </PlainCard>

      <PlainCard title={t("exchange.history")}>
        {exchange.history && exchange.history.length > 0 ? (
          <ol className="divide-y divide-line">
            {exchange.history.map((change) => (
              <li key={`${change.created_at}-${change.rate}`} className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 py-2.5 first:pt-0 last:pb-0">
                <span dir="ltr" className="font-latin font-semibold tabular-nums">
                  {formatRate(change.rate)}
                </span>
                <span className="text-sm text-soft-foreground">
                  {change.source === "manual"
                    ? change.actor?.name
                      ? t("exchange.byPerson", { name: change.actor.name })
                      : t("exchange.source.manual")
                    : t("exchange.source.sp_today")}
                </span>
                <span className="ms-auto text-xs text-soft-foreground">{formatDateTime(change.created_at)}</span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-sm text-soft-foreground">{t("exchange.historyEmpty")}</p>
        )}
      </PlainCard>

      <p className="flex items-start gap-2 rounded-lg bg-info-soft px-3 py-2.5 text-sm/6 text-info">
        <Info className="mt-1 size-4 shrink-0" aria-hidden />
        {t("exchange.oldOrders")}
      </p>

      <Dialog
        open={asked !== null}
        onOpenChange={(open) => {
          if (!open && !refresh.isPending) setAsked(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{asked?.can_confirm ? t("exchange.ask.title") : t("exchange.ask.outTitle")}</DialogTitle>
            <DialogDescription>
              {asked
                ? asked.can_confirm
                  ? t("exchange.ask.text", { rate: formatRate(asked.rate), previous: formatRate(asked.previous_rate) })
                  : t("exchange.ask.outText", { rate: formatRate(asked.rate) })
                : null}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:justify-start">
            {asked?.can_confirm ? (
              <Button type="button" className="h-11 rounded-lg px-4" loading={refresh.isPending} onClick={() => readNow(true)}>
                {t("exchange.ask.apply", { rate: formatRate(asked.rate) })}
              </Button>
            ) : null}
            <Button type="button" variant="outline" className="h-11 rounded-lg px-4" disabled={refresh.isPending} onClick={() => setAsked(null)}>
              {asked?.can_confirm ? t("exchange.ask.keep") : t("exchange.ask.ok")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <SaveBar
        pinned
        dirty={form.formState.isDirty}
        busy={busy}
        status={status}
        submitLabel={t("common.save")}
        onUndo={() => {
          form.reset();
          setStatus(undefined);
        }}
      />
    </form>
  );
}
