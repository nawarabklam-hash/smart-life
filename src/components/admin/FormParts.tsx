"use client";

import type { ReactNode } from "react";
import { Checkbox } from "@/components/admin/ui/checkbox";
import { cn } from "@/lib/utils";

/** Layout pieces shared by the admin forms (coupons, categories...). */

/** Text inputs in admin forms: tall enough for a thumb, 16px so phones do not zoom in. */
export const formInputClass = "h-11 rounded-lg text-base md:text-base";

/** A titled box of related fields. */
export function FormGroup({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <fieldset className="grid gap-4 rounded-xl p-4 ring-1 ring-foreground/10 sm:p-5">
      <legend className="sr-only">{title}</legend>
      <div aria-hidden>
        <p className="text-base font-semibold">{title}</p>
        {hint ? <p className="mt-0.5 text-sm text-soft-foreground">{hint}</p> : null}
      </div>
      {children}
    </fieldset>
  );
}

/** A unit after the number ("10 %", "50 $"): the wrapper is left-to-right like the number inside it. */
export function Suffix({ suffix, children }: { suffix: string; children: ReactNode }) {
  return (
    <div dir="ltr" className="relative">
      {children}
      <span aria-hidden className="pointer-events-none absolute inset-y-0 end-3 flex items-center font-latin text-soft-foreground">
        {suffix}
      </span>
    </div>
  );
}

/** A checkbox with its label and a one-line hint, the whole row clickable. */
export function CheckRow({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-lg p-3 ring-1 ring-foreground/10 has-data-checked:bg-primary/5 has-data-checked:ring-primary/40">
      <Checkbox checked={checked} onCheckedChange={(value) => onChange(value === true)} className="mt-0.5 size-5" />
      <span className="grid gap-0.5">
        <span className="text-[0.9375rem] font-medium">{label}</span>
        <span className="text-sm text-soft-foreground">{hint}</span>
      </span>
    </label>
  );
}

/** The small red star of a required field (owner's design). */
export function Required() {
  return (
    <span aria-hidden className="text-destructive">
      {" "}*
    </span>
  );
}

/** SEO lengths Google shows before cutting (owner's counters); the server allows more. */
export const SEO_TITLE_LIMIT = 60;
export const SEO_DESC_LIMIT = 160;

/** "42 / 60" under an SEO field; amber once it is longer than Google shows. */
export function Counter({ value, limit }: { value: string; limit: number }) {
  const length = value.trim().length;
  return (
    <span dir="ltr" className={cn("text-end text-xs tabular-nums", length > limit ? "font-semibold text-warning" : "text-soft-foreground")}>
      {length} / {limit}
    </span>
  );
}
