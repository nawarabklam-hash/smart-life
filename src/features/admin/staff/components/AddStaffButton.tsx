"use client";

import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { Plus, TriangleAlert } from "lucide-react";
import { ActionDialog, type SetFieldError } from "@/components/admin/ActionDialog";
import { formInputClass } from "@/components/admin/FormParts";
import { useToast } from "@/components/admin/Toast";
import { Button } from "@/components/admin/ui/button";
import { Dialog } from "@/components/admin/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/admin/ui/field";
import { Input } from "@/components/admin/ui/input";
import { isApiError } from "@/lib/api/errors";
import { emailTypo } from "../email-typos";
import { useAddStaff } from "../hooks";
import { staffFormSchema, type StaffForm } from "../schemas";

/**
 * The header's primary button: add a staff account (POST /admin/staff). The new account gets an
 * email to set its password; the list refreshes and shows it as a waiting invite.
 */
export function AddStaffButton() {
  const t = useTranslations("Staff");
  const router = useRouter();
  const toast = useToast();
  const add = useAddStaff();
  const [open, setOpen] = useState(false);
  // Bumped on every open: the dialog remounts, so it never keeps a value or an error from before.
  const [openCount, setOpenCount] = useState(0);
  const [error, setError] = useState<string>();
  const [refreshing, startRefresh] = useTransition();
  const busy = add.isPending || refreshing;

  function submit(values: StaffForm, setFieldError: SetFieldError) {
    setError(undefined);
    add.mutate(values, {
      onSuccess: () => {
        setOpen(false);
        toast.show({ kind: "success", text: t("done.added") });
        startRefresh(() => router.refresh());
      },
      onError: (cause) => {
        if (isApiError(cause)) {
          const fields = Object.entries(cause.fieldErrors);
          const placed = fields.filter(([field, messages]) => messages[0] !== undefined && setFieldError(field, messages[0]));
          if (fields.length > 0 && placed.length === fields.length) return;
          setError(cause.message || t("actions.error"));
          return;
        }
        setError(t("actions.error"));
      },
    });
  }

  return (
    <>
      <Button
        type="button"
        className="h-10 gap-1.5 rounded-lg px-4"
        onClick={() => {
          setError(undefined);
          setOpenCount((count) => count + 1);
          setOpen(true);
        }}
      >
        <Plus className="size-4.5" aria-hidden />
        {t("add")}
      </Button>
      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (!next && !busy) setOpen(false);
        }}
      >
        {open ? (
          <StaffFormDialog
            key={openCount}
            title={t("new.title")}
            description={t("new.text")}
            submitLabel={t("new.confirm")}
            defaults={{ name: "", email: "" }}
            busy={busy}
            error={error}
            onSubmit={submit}
          />
        ) : null}
      </Dialog>
    </>
  );
}

/** The name and email form, for a new account and for correcting a waiting invite (REQ13 19). */
export function StaffFormDialog({
  title,
  description,
  submitLabel,
  defaults,
  busy,
  error,
  onSubmit,
}: {
  title: string;
  description: string;
  submitLabel: string;
  defaults: StaffForm;
  busy: boolean;
  error: string | undefined;
  onSubmit: (values: StaffForm, setFieldError: SetFieldError) => void;
}) {
  const t = useTranslations("Staff");
  const ids = useId();
  const form = useForm<StaffForm>({ resolver: zodResolver(staffFormSchema), defaultValues: defaults });
  const errors = form.formState.errors;
  const typo = emailTypo(useWatch({ control: form.control, name: "email" }));

  const message = (field: keyof StaffForm) => {
    const fieldError = errors[field];
    if (!fieldError?.message) return undefined;
    return [
      { message: fieldError.type === "server" ? fieldError.message : t(`form.${fieldError.message}` as Parameters<typeof t>[0]) },
    ];
  };

  const submit = form.handleSubmit((values) =>
    onSubmit({ name: values.name.trim(), email: values.email.trim() }, (field, text) => {
      if (field !== "name" && field !== "email") return false;
      form.setError(field, { type: "server", message: text });
      return true;
    }),
  );

  const input = (field: keyof StaffForm) => (
    <Input
      placeholder={t(`form.placeholder.${field}`)}
      id={`${ids}-${field}`}
      type={field === "email" ? "email" : "text"}
      dir={field === "email" ? "ltr" : undefined}
      inputMode={field === "email" ? "email" : undefined}
      autoComplete="off"
      autoFocus={field === "name"}
      maxLength={field === "email" ? 190 : 120}
      className={formInputClass}
      aria-invalid={!!message(field)}
      aria-describedby={field === "email" && typo ? `${ids}-typo` : undefined}
      {...form.register(field)}
    />
  );

  return (
    <ActionDialog title={title} description={description} submitLabel={submitLabel} busy={busy} error={error} onSubmit={() => void submit()}>
      <Field data-invalid={!!message("name")}>
        <FieldLabel htmlFor={`${ids}-name`}>{t("new.name")}</FieldLabel>
        {input("name")}
        <FieldError errors={message("name")} />
      </Field>
      <Field data-invalid={!!message("email")}>
        <FieldLabel htmlFor={`${ids}-email`}>{t("new.email")}</FieldLabel>
        {input("email")}
        <FieldError errors={message("email")} />
        {typo && !message("email") ? (
          <p id={`${ids}-typo`} className="flex flex-wrap items-center gap-x-1.5 gap-y-1 rounded-lg bg-warning-soft px-3 py-2 text-sm/6 text-warning">
            <TriangleAlert className="size-4 shrink-0" aria-hidden />
            {t("typo.form", { part: typo.label })}
            <button
              type="button"
              className="rounded font-semibold underline underline-offset-2 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              onClick={() => form.setValue("email", typo.suggestion, { shouldValidate: true })}
            >
              <bdi dir="ltr">{t("typo.suggest", { email: typo.suggestion })}</bdi>
            </button>
          </p>
        ) : null}
      </Field>
    </ActionDialog>
  );
}
