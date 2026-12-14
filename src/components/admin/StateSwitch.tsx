"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { UseMutationResult } from "@tanstack/react-query";
import { Switch } from "@/components/admin/ui/switch";
import { ApiError } from "@/lib/api/errors";
import { cn } from "@/lib/utils";

/**
 * A switch with its state written next to it ("ظاهر" / "مخفي"): a product's visibility or
 * availability (SRS §6.5), a governorate's delivery or a district's visibility (§6.10). The new state
 * shows at once; the page is refreshed from the server after saving, and an error puts the old state back.
 */
export function StateSwitch({
  checked,
  label,
  onText,
  offText,
  errorText,
  mutation,
  disabled = false,
  hideText = false,
}: {
  checked: boolean;
  /** Read by screen readers, e.g. "إظهار «آيفون» في المتجر". */
  label: string;
  onText: string;
  offText: string;
  errorText: string;
  mutation: UseMutationResult<unknown, Error, boolean>;
  /** Not switchable now (e.g. a product that cannot be published yet). */
  disabled?: boolean;
  /** The state is said by a badge beside it: the words are for screen readers only. */
  hideText?: boolean;
}) {
  const router = useRouter();
  const [shown, setShown] = useState(checked);
  const [source, setSource] = useState(checked);
  const [error, setError] = useState<string | undefined>();
  const [refreshing, startRefresh] = useTransition();
  if (source !== checked) {
    setSource(checked);
    setShown(checked);
  }

  function change(next: boolean) {
    setShown(next);
    setError(undefined);
    mutation.mutate(next, {
      onSuccess: () => startRefresh(() => router.refresh()),
      onError: (failure) => {
        setShown(!next);
        const apiError = failure instanceof ApiError ? failure : new ApiError(0, null);
        setError(apiError.message || errorText);
        if (apiError.status === 401 || apiError.status === 404) startRefresh(() => router.refresh());
      },
    });
  }

  return (
    <span className="inline-grid gap-1">
      <label className="inline-flex cursor-pointer items-center has-disabled:cursor-not-allowed gap-2 text-sm whitespace-nowrap">
        <Switch
          checked={shown}
          onCheckedChange={change}
          disabled={disabled || mutation.isPending || refreshing}
          aria-label={label}
          onClick={(event) => event.stopPropagation()}
        />
        <span className={cn(shown ? "font-medium text-foreground" : "text-soft-foreground", hideText && "sr-only")}>{shown ? onText : offText}</span>
      </label>
      {error ? (
        <span role="alert" className="text-xs text-destructive">
          {error}
        </span>
      ) : null}
    </span>
  );
}
