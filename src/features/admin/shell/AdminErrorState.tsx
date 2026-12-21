"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Check, FileQuestion, FileSearch, Lock, Search, type LucideIcon } from "lucide-react";
import { tones } from "@/components/admin/tones";
import { Button, buttonVariants } from "@/components/admin/ui/button";
import { clientGet } from "@/lib/api/client";
import { isApiError, type ApiError } from "@/lib/api/errors";
import { damascusDayOf, formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { auditHref } from "../audit/schemas";
import { navItemFor, type NavItem, type Section } from "../nav";
import { entities, entityIdFrom, type EntityKey } from "./error-states";
import { OPEN_SEARCH_EVENT } from "./search-event";

/** The quick links under "or go to" (owner's design), each in its own section's colours. */
export type QuickLink = { key: NavItem["key"]; href: string; section: Section };

type Props =
  | { variant: "not-found"; links: QuickLink[] }
  | { variant: "entity-not-found"; entity: EntityKey; canAudit?: boolean }
  | { variant: "forbidden"; allowed: string[] };

const icons: Record<Props["variant"], LucideIcon> = { "not-found": FileQuestion, "entity-not-found": FileSearch, forbidden: Lock };

/**
 * The panel's error pages (owner's design, 2026-12-16), one card in three cases:
 * - not-found: a wrong link (sky): the path asked for, the panel search, and quick links;
 * - entity-not-found: the link is right but the item is not there (its section's colour);
 * - forbidden: a staff account on an owner's page (indigo), with what the account can open.
 * The colours come from data-section on the card itself, not from the page before it.
 */
export function AdminErrorState(props: Props) {
  const t = useTranslations("AdminError");
  const pathname = usePathname();
  const section: Section =
    props.variant === "entity-not-found" ? entities[props.entity].section : props.variant === "forbidden" ? "system" : "home";
  const Icon = icons[props.variant];

  let title: ReactNode;
  let text: ReactNode;
  let primary: { href: string; label: string };
  let extra: ReactNode = null;

  if (props.variant === "entity-not-found") {
    const entity = entities[props.entity];
    const id = entity.showId ? entityIdFrom(pathname, entity.list) : undefined;
    title = id
      ? t.rich(`entity.${props.entity}.title`, { id: () => <bdi dir="ltr">{id}</bdi> })
      : t(`entity.${props.entity}.titleNoId`);
    text = t(`entity.${props.entity}.text`);
    primary = { href: entity.list, label: t(`entity.${props.entity}.list`) };
    if (entity.api && id && /^[1-9]\d{0,9}$/.test(id)) {
      extra = <DeletedNote api={`${entity.api}/${id}`} canAudit={props.canAudit ?? false} />;
    }
  } else if (props.variant === "forbidden") {
    const item = navItemFor(pathname);
    title = t("forbidden.title");
    text = t("forbidden.text", { page: item ? t(`pages.${item.key}`) : pathname });
    primary = { href: "/admin", label: t("home") };
    extra =
      props.allowed.length > 0 ? (
        <div className="mt-4 w-full rounded-lg bg-row-hover px-4 py-3 text-start">
          <p className="text-[0.8125rem] font-semibold">{t("forbidden.canEnter")}</p>
          <ul className="mt-2 grid gap-1.5 text-[0.8125rem]">
            {props.allowed.map((name) => (
              <li key={name} className="flex items-center gap-2">
                <Check className="size-4 shrink-0 text-success" aria-hidden />
                {name}
              </li>
            ))}
          </ul>
        </div>
      ) : null;
  } else {
    title = t("notFound.title");
    text = t("notFound.text");
    primary = { href: "/admin", label: t("home") };
    extra = (
      <>
        <bdi dir="ltr" className="mt-3 block max-w-full truncate rounded-md bg-page px-2.5 py-1 font-mono text-xs text-soft-foreground">
          {pathname}
        </bdi>
        <button
          type="button"
          onClick={() => window.dispatchEvent(new Event(OPEN_SEARCH_EVENT))}
          className="mt-4 flex h-11 w-full items-center gap-2 rounded-lg border border-input bg-card px-3 text-start text-sm text-soft-foreground transition-colors duration-200 hover:border-sec-solid focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          <Search className="size-4 shrink-0" aria-hidden />
          <span className="min-w-0 flex-1 truncate">{t("notFound.search")}</span>
          <kbd dir="ltr" className="hidden rounded border border-line px-1.5 font-mono text-[0.6875rem] sm:inline">
            Ctrl K
          </kbd>
        </button>
      </>
    );
  }

  return (
    <div data-page="themed" className="animate-page-in flex min-h-[70vh] items-center justify-center py-8">
      <div data-section={section} className="grid w-full max-w-105 justify-items-center rounded-2xl border border-line bg-card p-5.5 text-center">
        <span className="flex size-15 items-center justify-center rounded-2xl bg-sec-tint text-sec-solid">
          <Icon className="size-7" aria-hidden />
        </span>
        <h1 className="mt-4 text-lg/7 font-bold text-title">{title}</h1>
        <p className="mt-1 text-[0.8125rem]/6 text-soft-foreground">{text}</p>
        {extra}
        <div className="mt-5 flex w-full flex-col gap-2 sm:flex-row sm:justify-center">
          <Link href={primary.href} className={buttonVariants({ className: "h-11 rounded-lg px-5" })}>
            {primary.label}
          </Link>
          <BackButton label={t("back")} />
        </div>
        {props.variant === "not-found" && props.links.length > 0 ? (
          <nav aria-label={t("notFound.orGo")} className="mt-5 w-full border-t border-line pt-4">
            <p className="text-xs text-soft-foreground">{t("notFound.orGo")}</p>
            <ul className="mt-2 flex flex-wrap justify-center gap-2">
              {props.links.map((link) => (
                <li key={link.key}>
                  <Link
                    href={link.href}
                    className={cn(
                      "inline-flex h-8 items-center rounded-full px-3.5 text-[0.8125rem] font-semibold transition-opacity duration-200 hover:opacity-80 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
                      tones[link.section].soft,
                    )}
                  >
                    {t(`pages.${link.key}`)}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ) : null}
      </div>
    </div>
  );
}

const subscribe = () => () => {};

/** "Back to the previous page": hidden when this tab has nowhere to go back to. */
function BackButton({ label }: { label: string }) {
  const router = useRouter();
  const canGoBack = useSyncExternalStore(
    subscribe,
    () => window.history.length > 1,
    () => false,
  );
  if (!canGoBack) return null;
  return (
    <Button type="button" variant="outline" className="h-11 rounded-lg px-5" onClick={() => router.back()}>
      {label}
    </Button>
  );
}

/**
 * "Deleted on … by …" (REQ14 2): the item's own endpoint answers 404 with when and by whom. Asked
 * from here because the not-found page is drawn before the page that hit the 404 finishes. Nothing
 * for an item that never existed. The audit link (that day's removals by that person) only for an
 * account that can read the log.
 */
function DeletedNote({ api, canAudit }: { api: string; canAudit: boolean }) {
  const t = useTranslations("AdminError");
  const query = useQuery({
    queryKey: ["admin", "deleted", api],
    retry: false,
    staleTime: Infinity,
    queryFn: async (): Promise<{ at: string; by: { id?: number | null; name?: string | null } | null } | null> => {
      try {
        await clientGet({ bff: "/api/admin", path: api });
        return null;
      } catch (error) {
        const at = isApiError(error) && error.status === 404 ? error.details.deleted_at : undefined;
        if (typeof at !== "string") return null;
        return { at, by: (error as ApiError).details.deleted_by as { id?: number | null; name?: string | null } | null };
      }
    },
  });
  const deleted = query.data;
  if (!deleted) return null;
  const day = damascusDayOf(deleted.at);
  const audit = canAudit ? auditHref({ kind: "remove", actor: deleted.by?.id ?? undefined, period: "custom", from: day, to: day }) : null;
  const date = formatDateTime(deleted.at);

  return (
    <p className="mt-3 w-full rounded-lg bg-row-hover px-4 py-3 text-[0.8125rem]/6">
      {deleted.by?.name ? t("deleted.by", { date, name: deleted.by.name }) : t("deleted.system", { date })}
      {audit ? (
        <>
          {" "}
          <Link href={audit} className="font-semibold text-primary hover:underline">
            {t("deleted.audit")}
          </Link>
        </>
      ) : null}
    </p>
  );
}
