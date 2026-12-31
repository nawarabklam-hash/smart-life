"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Check, Ellipsis, EyeOff, LoaderCircle, PackageCheck, PackageX, Pencil, TriangleAlert, X } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/admin/ui/popover";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/admin/ui/tooltip";
import { ApiError } from "@/lib/api/errors";
import { cn } from "@/lib/utils";
import { useSetVariantAvailability } from "../hooks";
import { VisibilitySwitch } from "./ProductSwitches";
import type { AdminProductListItem, MissingRequirement } from "../schemas";

/** The four publish conditions of SRS §2.3, in the order the checklist shows them. */
const requirements: MissingRequirement[] = ["name_ar", "category", "image", "priced_variant"];

const badge = "inline-flex h-6 shrink-0 items-center gap-1 rounded-full px-2.5 text-xs/none font-semibold whitespace-nowrap";

/**
 * What still blocks publishing (SRS §2.3), from the server's `missing_requirements`: "ناقص: سعر ·
 * صورة" (the first two, then "+n"). Hover or tap opens the full checklist. Nothing when ready.
 */
export function PublishBadge({ product }: { product: Pick<AdminProductListItem, "missing_requirements"> }) {
  const t = useTranslations("Products");
  const missing = requirements.filter((item) => product.missing_requirements.includes(item));
  if (missing.length === 0) return null;
  const shown = missing.slice(0, 2).map((item) => t(`missingShort.${item}`)).join(" · ");
  const rest = missing.length - 2;

  return (
    <Popover>
      <PopoverTrigger
        openOnHover
        delay={150}
        onClick={(event) => event.stopPropagation()}
        className={cn(badge, "cursor-help bg-warning-soft text-warning focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none")}
      >
        <TriangleAlert className="size-3.5" aria-hidden />
        {t("status.missingPrefix")} {shown}
        {rest > 0 ? <bdi dir="ltr" className="tabular-nums">{t("status.more", { count: rest })}</bdi> : null}
      </PopoverTrigger>
      <PopoverContent align="start" className="w-60 gap-2 p-3" onClick={(event) => event.stopPropagation()}>
        <p className="font-semibold">{t("status.checklist")}</p>
        <ul className="grid gap-1.5">
          {requirements.map((item) => {
            const lacking = missing.includes(item);
            return (
              <li key={item} className="flex items-center gap-2">
                {lacking ? <X className="size-4 shrink-0 text-warning" aria-hidden /> : <Check className="size-4 shrink-0 text-success" aria-hidden />}
                <span className={lacking ? "font-medium" : "text-soft-foreground"}>{t(`missing.${item}`)}</span>
                <span className="sr-only">{lacking ? t("status.lacking") : t("status.done")}</span>
              </li>
            );
          })}
        </ul>
      </PopoverContent>
    </Popover>
  );
}

/** The product page's badge: published, hidden, or what is missing. */
export function StoreStateBadge({ product }: { product: Pick<AdminProductListItem, "missing_requirements" | "is_visible"> }) {
  const t = useTranslations("Products.status");
  if (product.missing_requirements.length > 0) return <PublishBadge product={product} />;
  return product.is_visible ? (
    <span className={cn(badge, "bg-success-soft text-success")}>{t("published")}</span>
  ) : (
    <span className={cn(badge, "bg-muted text-soft-foreground")}>
      <EyeOff className="size-3.5" aria-hidden />
      {t("hidden")}
    </span>
  );
}

/**
 * The status column: the show / hide switch and, when a condition is missing, what is missing.
 * A product that is not ready cannot be switched on (owner's design; a tooltip says why), but one
 * already switched on can still be switched off.
 */
export function PublishStatus({ product }: { product: AdminProductListItem }) {
  const t = useTranslations("Products.visibility");
  const locked = !product.is_publishable && !product.is_visible;
  const toggle = <VisibilitySwitch id={product.id} name={product.name_ar} visible={product.is_visible} disabled={locked} />;

  return (
    <span className="inline-flex flex-wrap items-center gap-x-3 gap-y-1.5">
      {locked ? (
        <Tooltip>
          <TooltipTrigger render={<span tabIndex={0} onClick={(event) => event.stopPropagation()} className="rounded-md focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none" />}>
            {toggle}
          </TooltipTrigger>
          <TooltipContent>{t("notReadyTip")}</TooltipContent>
        </Tooltip>
      ) : (
        toggle
      )}
      <PublishBadge product={product} />
    </span>
  );
}

/** Available or not: a coloured dot and the word. Several variants: their summary, changed per variant in the product page. */
export function Stock({ product }: { product: AdminProductListItem }) {
  const t = useTranslations("Products.availability");
  return (
    <span className="inline-grid">
      <span className={cn("inline-flex items-center gap-1.5 text-sm", product.is_available ? "font-medium" : "font-medium text-danger")}>
        <span className={cn("size-2 shrink-0 rounded-full", product.is_available ? "bg-success" : "bg-red")} aria-hidden />
        {product.is_available ? t("available") : t("unavailable")}
      </span>
      {!product.is_available && product.coming_soon ? <span className="ps-3.5 text-xs text-soft-foreground">{t("comingSoon")}</span> : null}
      {product.stock_qty !== null && product.stock_qty !== undefined ? (
        <span className={cn("ps-3.5 text-xs tabular-nums", product.stock_qty === 0 ? "font-medium text-danger" : "text-soft-foreground")}>
          {t("stock", { count: product.stock_qty })}
        </span>
      ) : null}
      {product.single_variant_id ? null : <span className="ps-3.5 text-xs text-soft-foreground">{t("manyVariants")}</span>}
    </span>
  );
}

/**
 * The row's "•••" menu: edit, and (one active variant only) available or not (SRS §6.5). Show / hide
 * is the switch in the status column. The page is refreshed from the server after a
 * change; an error stays in the menu.
 */
export function ProductRowMenu({ product, href }: { product: AdminProductListItem; href: string }) {
  const t = useTranslations("Products.menu");
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const [refreshing, startRefresh] = useTransition();
  const availability = useSetVariantAvailability(product.single_variant_id ?? 0);
  const busy = availability.isPending || refreshing;

  const run = (mutate: (options: { onSuccess: () => void; onError: (failure: Error) => void }) => void) => {
    setError(undefined);
    mutate({
      onSuccess: () =>
        startRefresh(() => {
          router.refresh();
          setOpen(false);
        }),
      onError: (failure) => {
        const apiError = failure instanceof ApiError ? failure : new ApiError(0, null);
        setError(apiError.message || t("error"));
      },
    });
  };

  const item =
    "flex h-10 w-full items-center gap-2 rounded-md px-2.5 text-start text-sm hover:bg-muted focus-visible:bg-muted focus-visible:outline-none disabled:opacity-60";

  return (
    <Popover open={open} onOpenChange={(next) => (busy ? undefined : setOpen(next))}>
      <PopoverTrigger
        aria-label={t("label", { name: product.name_ar })}
        onClick={(event) => event.stopPropagation()}
        className="flex size-9 items-center justify-center rounded-md text-soft-foreground transition-colors duration-200 hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
      >
        {busy ? <LoaderCircle className="size-4.5 animate-spin" aria-hidden /> : <Ellipsis className="size-5" aria-hidden />}
      </PopoverTrigger>
      <PopoverContent align="end" className="w-56 gap-0 p-1.5" onClick={(event) => event.stopPropagation()}>
        <Link href={href} onClick={() => setOpen(false)} className={item}>
          <Pencil className="size-4 text-soft-foreground" aria-hidden />
          {t("edit")}
        </Link>
        {product.single_variant_id ? (
          <button
            type="button"
            disabled={busy}
            className={item}
            onClick={() => run((options) => availability.mutate(!product.is_available, options))}
          >
            {product.is_available ? <PackageX className="size-4 text-soft-foreground" aria-hidden /> : <PackageCheck className="size-4 text-soft-foreground" aria-hidden />}
            {product.is_available ? t("markUnavailable") : t("markAvailable")}
          </button>
        ) : null}
        {error ? (
          <p role="alert" className="mt-1 rounded-md bg-destructive/10 px-2.5 py-2 text-xs text-destructive">
            {error}
          </p>
        ) : null}
      </PopoverContent>
    </Popover>
  );
}
