"use client";

import { useId, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { Banknote, Copy, ImageUp, TriangleAlert, Wallet, type LucideIcon } from "lucide-react";
import { formInputClass } from "@/components/admin/FormParts";
import { LangSwitch, type Lang } from "@/components/admin/LangSwitch";
import { SaveBar, type SaveStatus } from "@/components/admin/SaveBar";
import { useToast } from "@/components/admin/Toast";
import { Field, FieldError, FieldLabel } from "@/components/admin/ui/field";
import { Input } from "@/components/admin/ui/input";
import { Switch } from "@/components/admin/ui/switch";
import { Textarea } from "@/components/admin/ui/textarea";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/admin/ui/tooltip";
import { ImageField } from "@/features/admin/uploads/components/ImageField";
import { adoptSaved } from "@/lib/adopt-saved";
import { useSavePayments, useSaveShamcash } from "../hooks";
import {
  looksLikeTestData,
  paymentFormSchema,
  paymentToForm,
  shamcashFormToInput,
  type PaymentForm,
  type PaymentSettings,
  type ShamcashSettings,
} from "../schemas";
import { failureText, useFieldMessage } from "./field-messages";
import { PlainCard, useSettingsTab } from "./SettingsWorkspace";

const accountFields = ["account_number", "account_name", "qr_path", "instructions_ar", "instructions_en"] as const;

/**
 * Payment (SRS §6.12, owner's design): the methods the customer chooses from, with Sham Cash's
 * account under its row, and a live copy of what the customer sees beside it. One save: the account
 * first (the server refuses Sham Cash without one), then the methods.
 */
export function PaymentTab({ payments, shamcash }: { payments: PaymentSettings; shamcash: ShamcashSettings }) {
  const t = useTranslations("Settings");
  const router = useRouter();
  const ids = useId();
  const id = (field: string) => `${ids}-${field}`;
  const saveMethods = useSavePayments();
  const saveAccount = useSaveShamcash();
  const [status, setStatus] = useState<SaveStatus>();
  const [refreshing, startRefresh] = useTransition();
  const [lang, setLang] = useState<Lang>("ar");
  const [qrSrc, setQrSrc] = useState<string | undefined>(shamcash.qr_url ?? undefined);
  const fieldMessage = useFieldMessage();
  const form = useForm<PaymentForm>({ resolver: zodResolver(paymentFormSchema), defaultValues: paymentToForm(payments, shamcash) });
  const errors = form.formState.errors;
  const values = useWatch({ control: form.control }) as PaymentForm;
  const busy = saveMethods.isPending || saveAccount.isPending || refreshing;
  const account = values.account;
  const testData = values.shamcash && (looksLikeTestData(account.account_number) || looksLikeTestData(account.account_name));

  const place = (field: string, message: string) => {
    const target = accountFields.find((name) => name === field);
    if (target) form.setError(`account.${target}`, { type: "server", message });
    else if (field === "cod" || field === "shamcash") form.setError(field, { type: "server", message });
    else return false;
    return true;
  };

  const saveNow = () =>
    new Promise<boolean>((resolve) => {
      setStatus(undefined);
      void form.handleSubmit(
        async (next) => {
          const dirty = form.formState.dirtyFields;
          const sent = structuredClone(form.getValues());
          try {
            if (dirty.account) {
              // The account is saved whole and needs both fields, even while Sham Cash is off.
              const empty = (["account_number", "account_name"] as const).filter((field) => next.account[field].trim() === "");
              if (empty.length > 0) {
                for (const field of empty) form.setError(`account.${field}`, { type: "manual", message: "required" });
                resolve(false);
                return;
              }
              await saveAccount.mutateAsync(shamcashFormToInput(next.account));
            }
            await saveMethods.mutateAsync({ cod: next.cod, shamcash: next.shamcash });
            adoptSaved(form, next, sent);
            setStatus({ kind: "saved", text: t("common.saved") });
            startRefresh(() => router.refresh());
            resolve(true);
          } catch (failure) {
            const text = failureText(failure, t("common.error"), place);
            if (text) setStatus({ kind: "error", text });
            resolve(false);
          }
        },
        () => resolve(false),
      )();
    });

  useSettingsTab({ dirty: form.formState.isDirty, save: saveNow });

  const methodSwitch = (method: "cod" | "shamcash") => (
    <Controller
      control={form.control}
      name={method}
      render={({ field }) => {
        const other = method === "cod" ? values.shamcash : values.cod;
        // The last method on cannot be turned off: one must stay on (SRS §6.12).
        const locked = field.value && !other;
        const control = (
          <Switch
            checked={field.value}
            disabled={locked}
            aria-label={t(`payment.${method}`)}
            onCheckedChange={(checked) => {
              setStatus(undefined);
              field.onChange(checked);
            }}
          />
        );
        return locked ? (
          <Tooltip>
            <TooltipTrigger render={<span tabIndex={0} className="inline-flex rounded-full focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none" />}>
              {control}
            </TooltipTrigger>
            <TooltipContent>{t("payment.lastOne")}</TooltipContent>
          </Tooltip>
        ) : (
          control
        );
      }}
    />
  );

  const text = (field: "account_number" | "account_name", maxLength: number, ltr = false) => {
    const error = fieldMessage(errors.account?.[field]);
    return (
      <Field data-invalid={!!error}>
        <FieldLabel htmlFor={id(field)}>
          {t(`shamcash.${field}`)}
          <span className="text-danger" aria-hidden>
            *
          </span>
        </FieldLabel>
        <Input
          placeholder={t(`shamcash.placeholder.${field}`)}
          id={id(field)}
          dir={ltr ? "ltr" : undefined}
          autoComplete="off"
          maxLength={maxLength}
          className={formInputClass}
          aria-invalid={!!error}
          aria-required
          {...form.register(`account.${field}`)}
        />
        <FieldError errors={error} />
      </Field>
    );
  };

  const instructionsField = lang === "ar" ? "instructions_ar" : "instructions_en";
  const instructionsError = fieldMessage(errors.account?.[instructionsField]);

  return (
    <form
      noValidate
      className="grid gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (!busy) void saveNow();
      }}
    >
      <div className="grid items-start gap-4 lg:grid-cols-[1.6fr_1fr]">
        <PlainCard title={t("payment.title")} hint={t("payment.hint")} className="min-w-0">
          <ul className="grid gap-3">
            <MethodRow icon={Banknote} title={t("payment.cod")} hint={t("payment.codHint")} control={methodSwitch("cod")} />
            <li className="grid gap-3">
              <MethodRow icon={Wallet} title={t("payment.shamcash")} hint={t("payment.shamcashHint")} control={methodSwitch("shamcash")} asItem={false} />
              {values.shamcash ? (
                <div className="animate-rise grid gap-4 rounded-lg border-[1.5px] border-sec-solid bg-row-hover p-4">
                  {testData ? (
                    <p role="status" className="flex items-start gap-2 rounded-lg bg-warning-soft px-3 py-2 text-sm/6 font-medium text-warning">
                      <TriangleAlert className="mt-1 size-4 shrink-0" aria-hidden />
                      {t("payment.testData")}
                    </p>
                  ) : null}
                  <div className="grid gap-4 sm:grid-cols-2">
                    {text("account_number", 64, true)}
                    {text("account_name", 100)}
                  </div>
                  <Controller
                    control={form.control}
                    name="account.qr_path"
                    render={({ field }) => (
                      <ImageField
                        purpose="shamcash_qr"
                        label={t("shamcash.qr")}
                        hint={t("shamcash.qrHint")}
                        saved={shamcash.qr_path && shamcash.qr_url ? { path: shamcash.qr_path, url: shamcash.qr_url } : null}
                        value={field.value}
                        onChange={field.onChange}
                        onSrc={setQrSrc}
                        error={errors.account?.qr_path?.message}
                      />
                    )}
                  />
                  <Field data-invalid={!!instructionsError}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <FieldLabel htmlFor={id(instructionsField)}>{t("shamcash.instructions")}</FieldLabel>
                      <LangSwitch lang={lang} onChange={setLang} label={t("shamcash.instructionsLang")} names={{ ar: t("lang.ar"), en: t("lang.en") }} />
                    </div>
                    <Textarea
                      key={instructionsField}
                      placeholder={t(`shamcash.placeholder.${instructionsField}`)}
                      id={id(instructionsField)}
                      dir={lang === "en" ? "ltr" : undefined}
                      rows={4}
                      maxLength={1000}
                      className="min-h-28 bg-card text-base md:text-base"
                      aria-invalid={!!instructionsError}
                      {...form.register(`account.${instructionsField}`)}
                    />
                    <FieldError errors={instructionsError} />
                  </Field>
                </div>
              ) : null}
            </li>
          </ul>
          <FieldError className="mt-3" errors={fieldMessage(errors.cod) ?? fieldMessage(errors.shamcash)} />
        </PlainCard>

        <CustomerPreview account={account} qrSrc={account.qr_path ? qrSrc : undefined} lang={lang} />
      </div>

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

/** One payment method: icon, name and what the customer does, with its switch at the end. */
function MethodRow({
  icon: Icon,
  title,
  hint,
  control,
  asItem = true,
}: {
  icon: LucideIcon;
  title: string;
  hint: string;
  control: ReactNode;
  asItem?: boolean;
}) {
  const body = (
    <div className="flex items-center gap-3 rounded-lg border border-line p-3">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-sec-tint text-sec-text">
        <Icon className="size-5" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-semibold">{title}</p>
        <p className="text-sm text-soft-foreground">{hint}</p>
      </div>
      {control}
    </div>
  );
  return asItem ? <li>{body}</li> : body;
}

/**
 * "This is what the customer sees" (owner's design): a copy of the Sham Cash step of the store's
 * checkout, updated while typing. The upload area is only a picture of it here.
 */
function CustomerPreview({ account, qrSrc, lang }: { account: PaymentForm["account"]; qrSrc?: string; lang: Lang }) {
  const t = useTranslations("Settings.preview");
  const toast = useToast();
  const number = account.account_number.trim();
  const name = account.account_name.trim();
  const instructions = (lang === "ar" ? account.instructions_ar : account.instructions_en).trim();

  async function copy() {
    try {
      await navigator.clipboard.writeText(number);
      toast.show({ kind: "success", text: t("copied") });
    } catch {
      toast.show({ kind: "error", text: t("copyFailed") });
    }
  }

  return (
    <PlainCard title={t("title")} hint={t("hint")} className="min-w-0 lg:sticky lg:top-4">
      <div className="grid gap-3 rounded-lg border border-line p-4" dir={lang === "en" ? "ltr" : "rtl"} lang={lang}>
        <p className="font-semibold">{t(`pay.${lang}`)}</p>
        {qrSrc ? (
          <span className="flex size-32 items-center justify-center justify-self-center rounded-lg bg-white p-2 ring-1 ring-line">
            {/* A preview of the uploaded file (blob or signed URL): not a page image. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qrSrc} alt={t("qr")} className="max-h-full max-w-full object-contain" />
          </span>
        ) : null}
        <div className="flex items-center gap-2 rounded-lg bg-muted px-3 py-2">
          <bdi dir="ltr" className="min-w-0 flex-1 truncate font-mono font-semibold">
            {number || "—"}
          </bdi>
          <button
            type="button"
            disabled={!number}
            onClick={() => void copy()}
            aria-label={t("copy")}
            className="flex size-8 items-center justify-center rounded-md text-chip-ink hover:bg-card focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:opacity-50"
          >
            <Copy className="size-4" aria-hidden />
          </button>
        </div>
        {name ? <p className="text-sm">{t(`holder.${lang}`, { name })}</p> : null}
        {instructions ? <p className="text-sm/6 whitespace-pre-line text-soft-foreground">{instructions}</p> : null}
        <div aria-disabled className="flex flex-col items-center gap-1 rounded-lg border border-dashed border-line px-3 py-4 text-sm text-soft-foreground">
          <ImageUp className="size-5" aria-hidden />
          {t(`upload.${lang}`)}
        </div>
      </div>
    </PlainCard>
  );
}
