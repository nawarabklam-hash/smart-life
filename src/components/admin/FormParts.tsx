"use client";

import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { GroupIcon, groupHeadClass } from "@/components/admin/GroupHead";
import { Checkbox } from "@/components/admin/ui/checkbox";
import { Switch } from "@/components/admin/ui/switch";
import { cn } from "@/lib/utils";

/** Layout pieces shared by the admin forms (coupons, categories...). */

/** Text inputs in admin forms: tall enough for a thumb, 16px so phones do not zoom in. */
export const formInputClass = "h-11 rounded-lg text-base md:text-base";

/**
 * A titled box of related fields: a white card with the #E2E7ED line, its head on a light strip of
 * the section's colour with the group's icon (owner's system, GroupHead).
 */
export function FormGroup({ title, hint, icon, children }: { title: string; hint?: string; icon?: LucideIcon; children: ReactNode }) {
  return (
    <fieldset className="grid min-w-0 gap-4 rounded-xl border border-line bg-card p-4 sm:p-5">
      <legend className="sr-only">{title}</legend>
      <div aria-hidden className={groupHeadClass}>
        {icon ? <GroupIcon icon={icon} /> : null}
        <div className="min-w-0 flex-1">
          <p className="text-[0.9375rem]/6 font-semibold text-sec-title">{title}</p>
          {hint ? <p className="text-[0.8125rem] text-sec-text">{hint}</p> : null}
        </div>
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

/**
 * A yes / no setting as a switch row (owner's design, every admin form): label and hint at the start,
 * the current state in words and the switch at the end. The whole row toggles it.
 */
export function SwitchRow({
  label,
  hint,
  on,
  off,
  checked,
  onChange,
}: {
  label: string;
  hint: string;
  /** The state in words: "ظاهرة" / "مخفية", "مفعّل" / "موقوف". */
  on: string;
  off: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2 ring-1 ring-foreground/10">
      <span className="grid gap-0.5">
        <span className="text-[0.9375rem] font-medium">{label}</span>
        <span className="text-[0.8125rem] text-soft-foreground">{hint}</span>
      </span>
      <span className="flex shrink-0 items-center gap-2 text-sm">
        <span className={checked ? "font-medium" : "text-soft-foreground"}>{checked ? on : off}</span>
        <Switch checked={checked} onCheckedChange={onChange} aria-label={label} />
      </span>
    </label>
  );
}
