"use client";

import { Eye, EyeOff } from "lucide-react";
import { useId, useState, type ComponentProps, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Store form fields (CLAUDE.md, Design: no UI kit in the store). A label above, the control, then a
 * hint or the error under it, tied together with aria-describedby. Works with react-hook-form's
 * `register()` (React 19 passes `ref` as a prop). 44px tall and 16px text: easy to tap, and iOS
 * does not zoom in on focus.
 */
const control =
  "h-11 w-full rounded-xl border border-fg-subtle bg-surface px-3 text-base text-fg placeholder:text-fg-subtle focus:border-primary focus:outline-2 focus:outline-primary/30 aria-invalid:border-danger disabled:opacity-60";

type Common = {
  label: string;
  error?: string;
  hint?: ReactNode;
  optionalLabel?: string;
};

function FieldFrame({ id, label, error, hint, optionalLabel, children }: Common & { id: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold text-fg">
        {label}
        {optionalLabel ? <span className="ms-1 font-normal text-fg-muted">{optionalLabel}</span> : null}
      </label>
      {children}
      {error ? (
        <p id={`${id}-message`} className="text-sm text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-message`} className="text-sm text-fg-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function TextField({ label, error, hint, optionalLabel, className, ...input }: Common & ComponentProps<"input">) {
  const id = useId();
  return (
    <FieldFrame id={id} label={label} error={error} hint={hint} optionalLabel={optionalLabel}>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || hint ? `${id}-message` : undefined}
        className={cn(control, className)}
        {...input}
      />
    </FieldFrame>
  );
}

/** A password typed left to right, with a show / hide button at its end. */
export function PasswordField({
  label,
  error,
  hint,
  showLabel,
  hideLabel,
  ...input
}: Common & { showLabel: string; hideLabel: string } & Omit<ComponentProps<"input">, "type">) {
  const id = useId();
  const [shown, setShown] = useState(false);
  return (
    <FieldFrame id={id} label={label} error={error} hint={hint}>
      <div className="relative" dir="ltr">
        <input
          id={id}
          type={shown ? "text" : "password"}
          dir="ltr"
          aria-invalid={error ? true : undefined}
          aria-describedby={error || hint ? `${id}-message` : undefined}
          className={cn(control, "pe-11")}
          {...input}
        />
        <button
          type="button"
          onClick={() => setShown((value) => !value)}
          aria-label={shown ? hideLabel : showLabel}
          aria-pressed={shown}
          className="absolute inset-y-0 end-0 grid w-11 place-items-center rounded-e-xl text-fg-muted hover:text-fg focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
        >
          {shown ? <EyeOff className="size-5" aria-hidden /> : <Eye className="size-5" aria-hidden />}
        </button>
      </div>
    </FieldFrame>
  );
}

/** A native select: the phone's own picker, which is the easiest to use on a small screen. */
export function SelectField({ label, error, hint, optionalLabel, className, children, ...select }: Common & ComponentProps<"select">) {
  const id = useId();
  return (
    <FieldFrame id={id} label={label} error={error} hint={hint} optionalLabel={optionalLabel}>
      <select
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || hint ? `${id}-message` : undefined}
        className={cn(control, "pe-8", className)}
        {...select}
      >
        {children}
      </select>
    </FieldFrame>
  );
}

/** Several lines of text (notes): the same frame, grows with the page rather than scrolling inside. */
export function TextAreaField({ label, error, hint, optionalLabel, className, ...textarea }: Common & ComponentProps<"textarea">) {
  const id = useId();
  return (
    <FieldFrame id={id} label={label} error={error} hint={hint} optionalLabel={optionalLabel}>
      <textarea
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || hint ? `${id}-message` : undefined}
        className={cn(control, "h-auto min-h-24 resize-y py-2.5", className)}
        {...textarea}
      />
    </FieldFrame>
  );
}

/** A message for the whole form: the server's error, or a success note. */
export function FormAlert({ tone = "danger", children }: { tone?: "danger" | "success"; children: ReactNode }) {
  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      className={cn(
        "rounded-xl border px-4 py-3 text-sm/6",
        tone === "danger" ? "border-danger/40 bg-danger/10 text-danger" : "border-success/40 bg-success/10 text-success",
      )}
    >
      {children}
    </div>
  );
}
