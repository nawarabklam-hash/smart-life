"use client";

import { Minus, Plus } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

/** A cart line holds 1 to 999 pieces (contract: CartItemInput). */
export const MAX_QTY = 999;

/**
 * "− 3 +" in a capsule (product page and cart). The number can be typed too (owner's decision):
 * digits only (Latin or Arabic-Indic, shown Latin), 1 to `max`. A valid number counts while typing;
 * an empty or 0 field goes back to the last quantity when the field is left.
 * `size`: "lg" 44px (product page), "sm" 32px (cart lines, owner's cart spec).
 */
export function QtyStepper({
  qty,
  onChange,
  max = MAX_QTY,
  disabled = false,
  size = "lg",
  labels,
  className,
}: {
  qty: number;
  onChange: (qty: number) => void;
  max?: number;
  disabled?: boolean;
  size?: "lg" | "sm";
  labels: { quantity: string; decrease: string; increase: string };
  className?: string;
}) {
  const small = size === "sm";
  const stepper = cn(
    "grid place-items-center rounded-full text-fg transition-colors hover:bg-surface-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary disabled:text-fg-muted disabled:hover:bg-transparent",
    small ? "size-8" : "size-11",
  );
  const icon = small ? "size-3.5" : "size-4";

  return (
    <div
      className={cn(
        "flex w-fit shrink-0 items-center rounded-full border border-control-border",
        small ? "h-8" : "h-11",
        disabled && "border-transparent bg-border text-fg-muted",
        className,
      )}
    >
      <button type="button" onClick={() => onChange(qty - 1)} disabled={disabled || qty <= 1} aria-label={labels.decrease} className={stepper}>
        <Minus className={icon} aria-hidden />
      </button>
      <QtyInput qty={qty} onChange={onChange} max={max} disabled={disabled} label={labels.quantity} small={small} />
      <button type="button" onClick={() => onChange(qty + 1)} disabled={disabled || qty >= max} aria-label={labels.increase} className={stepper}>
        <Plus className={icon} aria-hidden />
      </button>
    </div>
  );
}

function QtyInput({
  qty,
  onChange,
  max,
  disabled,
  label,
  small,
}: {
  qty: number;
  onChange: (qty: number) => void;
  max: number;
  disabled: boolean;
  label: string;
  small: boolean;
}) {
  // What is being typed; null when the field shows the quantity itself.
  const [draft, setDraft] = useState<string | null>(null);

  const change = (raw: string) => {
    const digits = raw
      .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
      .replace(/\D/g, "")
      .slice(0, String(max).length);
    setDraft(digits);
    const value = Number(digits);
    if (value >= 1) onChange(Math.min(value, max));
  };

  return (
    <input
      type="text"
      inputMode="numeric"
      autoComplete="off"
      aria-label={label}
      value={draft ?? String(qty)}
      onChange={(event) => change(event.target.value)}
      onFocus={(event) => event.target.select()}
      onBlur={() => setDraft(null)}
      onKeyDown={(event) => {
        if (event.key === "Enter") event.currentTarget.blur();
      }}
      disabled={disabled}
      dir="ltr"
      className={cn(
        "bg-transparent text-center font-bold tabular-nums outline-none focus-visible:rounded-md focus-visible:ring-2 focus-visible:ring-primary disabled:text-fg-muted",
        small ? "w-8 text-sm" : "w-10 text-base",
      )}
    />
  );
}
