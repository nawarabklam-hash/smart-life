"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { CreditCard } from "lucide-react";
import { CheckRow } from "@/components/admin/FormParts";
import { useSavePayments } from "../hooks";
import type { PaymentSettings } from "../schemas";
import { SettingsCard, failureStatus, type SaveStatus } from "./SettingsCard";

/**
 * Payment methods (SRS §6.12): cash on delivery and Sham Cash, on or off, one at least. The server
 * refuses Sham Cash before its account is saved; its message is shown as is.
 */
export function PaymentSettingsForm({ payments }: { payments: PaymentSettings }) {
  const t = useTranslations("Settings");
  const router = useRouter();
  const save = useSavePayments();
  const [values, setValues] = useState(payments);
  const [source, setSource] = useState(payments);
  const [status, setStatus] = useState<SaveStatus>();
  const [refreshing, startRefresh] = useTransition();
  if (source !== payments) {
    setSource(payments);
    setValues(payments);
  }

  function submit() {
    setStatus(undefined);
    if (!values.cod && !values.shamcash) {
      setStatus({ kind: "error", text: t("error.onePayment") });
      return;
    }
    save.mutate(values, {
      onSuccess: () => {
        setStatus({ kind: "saved" });
        startRefresh(() => router.refresh());
      },
      onError: (failure) => setStatus(failureStatus(failure, t("common.error"), () => false)),
    });
  }

  const change = (key: "cod" | "shamcash") => (checked: boolean) => {
    setStatus(undefined);
    setValues((current) => ({ ...current, [key]: checked }));
  };

  return (
    <SettingsCard
      id="payments"
      title={t("sections.payments")}
      hint={t("payments.hint")}
      icon={CreditCard}
      busy={save.isPending || refreshing}
      status={status}
      onSubmit={submit}
    >
      <div className="grid gap-2 sm:grid-cols-2">
        <CheckRow label={t("payments.cod")} hint={t("payments.codHint")} checked={values.cod} onChange={change("cod")} />
        <CheckRow label={t("payments.shamcash")} hint={t("payments.shamcashHint")} checked={values.shamcash} onChange={change("shamcash")} />
      </div>
    </SettingsCard>
  );
}
