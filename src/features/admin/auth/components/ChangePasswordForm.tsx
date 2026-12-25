"use client";

import { useLayoutEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { Check, CircleCheck, Circle } from "lucide-react";
import { Button } from "@/components/admin/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/admin/ui/field";
import { openFresh } from "@/lib/open-fresh";
import { cn } from "@/lib/utils";
import { adminChangePassword } from "../actions";
import { changePasswordSchema, passwordChecks, passwordStrength, type ChangePasswordInput } from "../schemas";
import { PasswordInput } from "./PasswordInput";

const empty: ChangePasswordInput = { current_password: "", password: "", confirm: "" };
type Name = keyof ChangePasswordInput;

const levelBar = { weak: "bg-danger", medium: "bg-warning", strong: "bg-success" } as const;
const levelText = { weak: "text-danger", medium: "text-warning", strong: "text-success" } as const;

/**
 * Change one's own password (owner or staff), with the current one (owner's design): a strength bar
 * and a live checklist under the new password, a match line under the confirmation, and Caps Lock
 * warnings. The button is never disabled: a press checks, and the first error gets the focus. On
 * success the form clears and a banner says the other devices were signed out; this one stays in.
 */
export function ChangePasswordForm() {
  const t = useTranslations("Password");
  const [done, setDone] = useState<number | null>(null);
  const [serverMessage, setServerMessage] = useState<string | undefined>();
  const [shown, setShown] = useState<Record<Name, boolean>>({ current_password: false, password: false, confirm: false });
  const [pending, startTransition] = useTransition();
  const form = useForm<ChangePasswordInput>({ resolver: zodResolver(changePasswordSchema), defaultValues: empty });
  const { errors } = form.formState;

  // Next keeps a page you left alive, hidden: typed passwords and old messages must not stay in it.
  const { reset } = form;
  useLayoutEffect(
    () => () => {
      reset();
      setDone(null);
      setServerMessage(undefined);
      setShown({ current_password: false, password: false, confirm: false });
    },
    [reset],
  );

  const [current, password, confirm] = useWatch({ control: form.control, name: ["current_password", "password", "confirm"] });

  const onSubmit = form.handleSubmit((values) => {
    setServerMessage(undefined);
    setDone(null);
    startTransition(async () => {
      const result = await adminChangePassword(values);
      if (result.signedOut) return openFresh("/admin/login");
      if (result.ok) {
        form.reset(empty);
        setShown({ current_password: false, password: false, confirm: false });
        setDone(result.revokedSessions ?? 0);
        return;
      }
      let placed = false;
      for (const name of ["current_password", "password"] as const) {
        const message = result.fieldErrors?.[name]?.[0];
        if (message) {
          form.setError(name, { type: "server", message }, { shouldFocus: !placed });
          placed = true;
        }
      }
      if (!placed) setServerMessage(result.message);
    });
  });

  const fieldError = (name: Name) => {
    const error = errors[name];
    if (!error?.message) return undefined;
    return [{ message: error.type === "server" ? error.message : t(`error.${error.message}` as Parameters<typeof t>[0]) }];
  };

  const input = (name: Name, autoComplete: string) => (
    <PasswordInput
      id={name}
      shown={shown[name]}
      onToggle={() => setShown((now) => ({ ...now, [name]: !now[name] }))}
      showLabel={t("showPassword")}
      hideLabel={t("hidePassword")}
      capsLabel={t("capsLock")}
      autoComplete={autoComplete}
      aria-invalid={!!errors[name]}
      aria-describedby={name === "password" && password ? "password-checks" : undefined}
      {...form.register(name, { onChange: () => setDone(null) })}
    />
  );

  const checks = passwordChecks(password, current);
  const strength = passwordStrength(password);
  const rules = [
    { key: "length", ok: checks.length },
    { key: "digit", ok: checks.digit },
    { key: "upperSymbol", ok: checks.upperSymbol },
    { key: "different", ok: checks.different },
  ] as const;

  return (
    <div className="grid gap-4">
      {done !== null ? (
        <p role="status" className="flex items-start gap-2 rounded-xl bg-success-soft px-4 py-3 text-sm/6 font-medium text-success">
          <CircleCheck className="mt-0.5 size-4.5 shrink-0" aria-hidden />
          {t("changed", { count: done })}
        </p>
      ) : null}

      <form method="post" onSubmit={onSubmit} noValidate className="rounded-xl border border-line bg-card p-4 sm:p-5">
        <FieldGroup className="gap-5">
          {serverMessage ? (
            <p role="alert" className="rounded-lg bg-danger-soft px-4 py-3 text-sm/6 text-danger">
              {serverMessage}
            </p>
          ) : null}

          <Field data-invalid={!!errors.current_password}>
            <div className="flex items-center justify-between gap-2">
              <FieldLabel htmlFor="current_password">{t("current")}</FieldLabel>
              <Link href="/admin/forgot-password" className="text-xs font-medium text-sec-text underline-offset-2 hover:underline">
                {t("forgotLink")}
              </Link>
            </div>
            {input("current_password", "current-password")}
            <FieldError errors={fieldError("current_password")} />
          </Field>

          <Field data-invalid={!!errors.password}>
            <FieldLabel htmlFor="password">{t("password")}</FieldLabel>
            {input("password", "new-password")}
            {password ? (
              <div id="password-checks" className="grid gap-2">
                <div className="flex items-center gap-3">
                  <div className="grid flex-1 grid-cols-4 gap-1" aria-hidden>
                    {[1, 2, 3, 4].map((part) => (
                      <span key={part} className={cn("h-1.5 rounded-full", part <= strength.score ? levelBar[strength.level] : "bg-tab-count")} />
                    ))}
                  </div>
                  <span className={cn("text-xs font-semibold", levelText[strength.level])}>{t(`strength.${strength.level}`)}</span>
                </div>
                <ul className="grid gap-1 text-xs">
                  {rules.map((rule) => (
                    <li key={rule.key} className={cn("flex items-center gap-1.5", rule.ok ? "text-success" : "text-soft-foreground")}>
                      {rule.ok ? <Check className="size-3.5 shrink-0" aria-hidden /> : <Circle className="size-3.5 shrink-0" aria-hidden />}
                      <span>
                        {t(`rules.${rule.key}`)}
                        <span className="sr-only">{rule.ok ? t("rules.met") : t("rules.notMet")}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            <FieldError errors={fieldError("password")} />
          </Field>

          <Field data-invalid={!!errors.confirm}>
            <FieldLabel htmlFor="confirm">{t("confirm")}</FieldLabel>
            {input("confirm", "new-password")}
            {confirm && !errors.confirm ? (
              confirm === password ? (
                <p className="flex items-center gap-1.5 text-xs font-medium text-success">
                  <Check className="size-3.5" aria-hidden />
                  {t("match")}
                </p>
              ) : (
                <p className="text-xs font-medium text-danger">{t("noMatch")}</p>
              )
            ) : null}
            <FieldError errors={fieldError("confirm")} />
          </Field>

          <Button type="submit" size="lg" loading={pending} className="h-11 w-full text-base">
            {pending ? t("changing") : t("change")}
          </Button>
        </FieldGroup>
      </form>
    </div>
  );
}
