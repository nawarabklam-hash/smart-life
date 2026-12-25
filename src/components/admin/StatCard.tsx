"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { formatCount } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Card } from "./Card";

/**
 * A small figure above a list (owner's design): label and number on a white card; the number is
 * dark, or a meaning colour through `valueClassName` ("waiting for you"). The number
 * counts up from 0 in 600ms the first time it shows (not with reduced motion). With `href` the whole
 * card is a link that lifts on hover. `value` must come from the API: never a made-up number.
 */
export function StatCard({
  label,
  value,
  href,
  hint,
  money,
  valueClassName,
}: {
  label: string;
  /** Null: the figure could not be read, shown as "—". */
  value: number | null;
  href?: string;
  hint?: ReactNode;
  /** An amount already formatted by lib/format (shown as is, no count-up). */
  money?: string;
  /** Extra classes for the number (e.g. the amber of "waiting"). */
  valueClassName?: string;
}) {
  const shown = useCountUp(value ?? 0);
  const body = (
    <div className="grid gap-1 p-4 pt-5">
      <p className="text-sm text-soft-foreground">{label}</p>
      <p className={cn("text-2xl/8 font-bold text-stat-ink tabular-nums", valueClassName)}>
        {money ? (
          <span dir="ltr" className="inline-block font-latin">
            {money}
          </span>
        ) : value === null ? (
          "—"
        ) : (
          formatCount(shown)
        )}
      </p>
      {hint ? <p className="text-[0.8125rem] text-soft-foreground">{hint}</p> : null}
    </div>
  );
  return (
    <Card interactive={Boolean(href)}>
      {href ? (
        <Link href={href} className="block focus-visible:bg-row-hover focus-visible:outline-none">
          {body}
        </Link>
      ) : (
        body
      )}
    </Card>
  );
}

/** 0 → value over 600ms with an ease-out curve, once per mount. Reduced motion: the value at once. */
function useCountUp(value: number): number {
  const [shown, setShown] = useState(value);
  const started = useRef(false);
  useEffect(() => {
    const animate = !started.current && value !== 0 && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    started.current = true;
    const start = performance.now();
    let frame = 0;
    // Every state change happens in an animation frame, never directly in the effect.
    const step = (now: number) => {
      const progress = animate ? Math.min(1, (now - start) / 600) : 1;
      setShown(Math.round(value * (1 - (1 - progress) ** 3)));
      if (progress < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return shown;
}
