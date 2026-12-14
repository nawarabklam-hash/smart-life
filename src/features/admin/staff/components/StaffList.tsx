"use client";

import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { CircleCheck, KeyRound, Plus, UserRound } from "lucide-react";
import { ActionDialog, type SetFieldError } from "@/components/admin/ActionDialog";
import { formInputClass } from "@/components/admin/FormParts";
import { Button } from "@/components/admin/ui/button";
import { Dialog } from "@/components/admin/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/admin/ui/field";
import { Input } from "@/components/admin/ui/input";
import { isApiError } from "@/lib/api/errors";
import { formatDate, formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useAddStaff, useStaffAction, type StaffAction } from "../hooks";
import { staffFormSchema, type StaffForm, type StaffMember } from "../schemas";

type Open = { kind: "add" } | { kind: StaffAction; member: StaffMember } | null;
type Done = "added" | StaffAction;

const tabs = ["active", "disabled"] as const;

/**
 * The staff accounts (SRS §4.5): name, email, status, whether the password is set yet, and the last
 * sign-in. The owner adds one (an invite email follows), disables or enables it, and sends the
 * invite again while no password is set. Staff are never deleted: the audit log points to them.
 */
export function StaffList({ staff }: { staff: StaffMember[] }) {
  const t = useTranslations("Staff");
  const router = useRouter();
  const [open, setOpen] = useState<Open>(null);
  // Bumped on every open: the dialog remounts, so it never keeps a value or an error from before.
  const [openCount, setOpenCount] = useState(0);
  const [error, setError] = useState<string>();
  const [done, setDone] = useState<Done | null>(null);
  const [pendingId, setPendingId] = useState<number | null>(null);
  // Two tabs: working staff, and disabled ones (people who left; SRS §4.5, never deleted).
  const [tab, setTab] = useState<(typeof tabs)[number]>("active");
  const [refreshing, startRefresh] = useTransition();
  const add = useAddStaff();
  const action = useStaffAction(pendingId ?? 0);
  const busy = add.isPending || action.isPending || refreshing;

  function openDialog(next: Open) {
    setError(undefined);
    setDone(null);
    setOpenCount((count) => count + 1);
    if (next && next.kind !== "add") setPendingId(next.member.id);
    setOpen(next);
  }

  function finish(result: Done) {
    setOpen(null);
    setDone(result);
    startRefresh(() => router.refresh());
  }

  function failed(cause: unknown, setFieldError?: SetFieldError) {
    if (isApiError(cause)) {
      const fields = Object.entries(cause.fieldErrors);
      const placed = setFieldError ? fields.filter(([field, messages]) => messages[0] !== undefined && setFieldError(field, messages[0])) : [];
      if (fields.length > 0 && placed.length === fields.length) return;
      setError(cause.message || t("actions.error"));
      if (cause.status === 409) startRefresh(() => router.refresh());
      return;
    }
    setError(t("actions.error"));
  }

  const state = { busy, error };
  const current = staff.filter((member) => member.status === "active");
  const former = staff.filter((member) => member.status !== "active");
  const shown = tab === "active" ? current : former;

  // One account. A disabled member's name is grey on a grey list (no opacity: text keeps its AA contrast).
  const row = (member: StaffMember) => {
    const active = member.status === "active";
    return (
      <li key={member.id} className={cn("flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3.5", active ? "bg-card" : "")}>
        <div className="min-w-0 flex-1 basis-56">
          <p className="flex flex-wrap items-center gap-2">
            <span className={cn("truncate font-semibold", !active && "text-soft-foreground")}>{member.name}</span>
            <span
              className={cn(
                "inline-flex h-6 items-center rounded-full px-2.5 text-xs/none font-semibold",
                active ? "bg-success-soft text-success" : "bg-muted text-soft-foreground",
              )}
            >
              {t(`status.${member.status}`)}
            </span>
            {member.has_password === false && active ? (
              <span className="inline-flex h-6 items-center gap-1 rounded-full bg-warning-soft px-2.5 text-xs/none font-semibold text-warning">
                <KeyRound className="size-3.5" aria-hidden />
                {t("noPassword")}
              </span>
            ) : null}
          </p>
          <bdi dir="ltr" className="block truncate text-sm text-soft-foreground">
            {member.email}
          </bdi>
          <p className="mt-0.5 text-sm text-soft-foreground">
            {member.last_login_at ? t("lastLogin", { date: formatDateTime(member.last_login_at) }) : t("neverLoggedIn")}
            {" · "}
            {t("added", { date: formatDate(member.created_at) })}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {member.has_password === false && active ? (
            <Button
              type="button"
              variant="outline"
              className="h-10 rounded-lg px-3"
              onClick={() => openDialog({ kind: "resend", member })}
            >
              {t("actions.resend")}
            </Button>
          ) : null}
          <Button
            type="button"
            variant="outline"
            className={cn("h-10 rounded-lg px-3", active && "border-danger-line text-destructive hover:bg-danger-soft hover:text-destructive")}
            onClick={() => openDialog({ kind: active ? "disable" : "enable", member })}
          >
            {active ? t("actions.disable") : t("actions.enable")}
          </Button>
        </div>
      </li>
    );
  };


  return (
    <section className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-soft-foreground">{t("count", { count: current.length })}</p>
        <Button type="button" className="h-10 gap-1.5 rounded-lg px-4" onClick={() => openDialog({ kind: "add" })}>
          <Plus className="size-4.5" aria-hidden />
          {t("add")}
        </Button>
      </div>

      {done ? (
        <p role="status" className="flex items-center gap-2 rounded-lg bg-success-soft px-3 py-2.5 text-sm/6 font-medium text-success">
          <CircleCheck className="size-4.5 shrink-0" aria-hidden />
          {t(`done.${done}`)}
        </p>
      ) : null}

      {staff.length === 0 ? (
        <div className="flex flex-col items-center rounded-xl bg-muted/60 px-4 py-12 text-center">
          <UserRound className="size-8 text-muted-foreground" aria-hidden />
          <p className="mt-3 text-soft-foreground">{t("empty")}</p>
        </div>
      ) : (
        <div className="grid gap-3">
          <div role="tablist" aria-label={t("tabsLabel")} className="flex w-max max-w-full gap-1 overflow-x-auto rounded-xl bg-muted p-1">
            {tabs.map((name) => (
              <button
                key={name}
                id={`staff-tab-${name}`}
                type="button"
                role="tab"
                aria-selected={tab === name}
                aria-controls="staff-panel"
                onClick={() => setTab(name)}
                className={cn(
                  "flex h-10 items-center gap-1.5 rounded-lg px-4 text-sm font-medium whitespace-nowrap transition-colors duration-300 focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none",
                  tab === name ? "bg-background text-foreground shadow-sm" : "text-soft-foreground hover:text-foreground",
                )}
              >
                {t(`tabs.${name}`)}
                <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-semibold tabular-nums">{(name === "active" ? current : former).length}</span>
              </button>
            ))}
          </div>
          <div id="staff-panel" role="tabpanel" aria-labelledby={`staff-tab-${tab}`} className="grid gap-2">
            {tab === "disabled" ? <p className="text-sm text-soft-foreground">{t("former.hint")}</p> : null}
            {shown.length ? (
              <ul className={cn("divide-y overflow-hidden rounded-xl ring-1 ring-foreground/10", tab === "disabled" && "bg-muted/40")}>
                {shown.map(row)}
              </ul>
            ) : (
              <p className="rounded-xl bg-muted/60 px-4 py-6 text-center text-soft-foreground">
                {tab === "active" ? t("noActive") : t("noFormer")}
              </p>
            )}
          </div>
        </div>
      )}

      <Dialog
        open={open !== null}
        onOpenChange={(next) => {
          if (!next && !busy) setOpen(null);
        }}
      >
        {open?.kind === "add" ? (
          <AddStaffDialog
            key={openCount}
            {...state}
            onSubmit={(values, setFieldError) =>
              add.mutate(values, { onSuccess: () => finish("added"), onError: (cause) => failed(cause, setFieldError) })
            }
          />
        ) : null}
        {open && open.kind !== "add" ? (
          <ActionDialog
            key={openCount}
            title={t(`${open.kind}.title`, { name: open.member.name })}
            description={t(`${open.kind}.text`)}
            submitLabel={t(`${open.kind}.confirm`)}
            destructive={open.kind === "disable"}
            {...state}
            onSubmit={() => {
              const kind = open.kind;
              action.mutate(kind, { onSuccess: () => finish(kind), onError: (cause) => failed(cause) });
            }}
          />
        ) : null}
      </Dialog>
    </section>
  );
}

function AddStaffDialog({
  busy,
  error,
  onSubmit,
}: {
  busy: boolean;
  error: string | undefined;
  onSubmit: (values: StaffForm, setFieldError: SetFieldError) => void;
}) {
  const t = useTranslations("Staff");
  const ids = useId();
  const form = useForm<StaffForm>({ resolver: zodResolver(staffFormSchema), defaultValues: { name: "", email: "" } });
  const errors = form.formState.errors;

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

  const input = (field: keyof StaffForm, ltr: boolean) => (
    <Field data-invalid={!!message(field)}>
      <FieldLabel htmlFor={`${ids}-${field}`}>{t(`new.${field}`)}</FieldLabel>
      <Input
        placeholder={t(`form.placeholder.${field}` as Parameters<typeof t>[0])}
        id={`${ids}-${field}`}
        type={field === "email" ? "email" : "text"}
        dir={ltr ? "ltr" : undefined}
        inputMode={field === "email" ? "email" : undefined}
        autoComplete="off"
        autoFocus={field === "name"}
        maxLength={field === "email" ? 190 : 120}
        className={formInputClass}
        aria-invalid={!!message(field)}
        {...form.register(field)}
      />
      <FieldError errors={message(field)} />
    </Field>
  );

  return (
    <ActionDialog
      title={t("new.title")}
      description={t("new.text")}
      submitLabel={t("new.confirm")}
      busy={busy}
      error={error}
      onSubmit={() => void submit()}
    >
      {input("name", false)}
      {input("email", true)}
    </ActionDialog>
  );
}
