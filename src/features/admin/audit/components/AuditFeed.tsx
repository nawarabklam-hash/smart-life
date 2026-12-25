"use client";

import { useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { ArrowLeftRight, ChevronDown, Pencil, Plus, ShieldAlert, X, type LucideIcon } from "lucide-react";
import { Badge } from "@/components/admin/Badge";
import { orderStatusTone } from "@/components/admin/OrderStatusBadge";
import { Button } from "@/components/admin/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/admin/ui/dialog";
import { adminMessages } from "@/features/admin/i18n";
import { damascusDayOf, formatDateTime, formatDayMonth, formatTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { bundle, changedFields, kindOf, longFields, reportMissingVerb, summaryFields, verbKey, type AuditKind } from "../actions";
import { lineDiff, textLines } from "../diff";
import { useMoreAuditLogs } from "../hooks";
import { AUDIT_PAGES_PER_LOAD, subjectHref, type AuditApiQuery, type AuditLog } from "../schemas";

/** The row's square by kind of change (owner's design): meaning colours only. */
const kinds: Record<AuditKind, { icon: LucideIcon; tone: string }> = {
  create: { icon: Plus, tone: "bg-success-soft text-success" },
  update: { icon: Pencil, tone: "bg-tab-count text-chip-ink" },
  status: { icon: ArrowLeftRight, tone: "bg-warning-soft text-warning" },
  remove: { icon: X, tone: "bg-danger-soft text-danger" },
  access: { icon: ShieldAlert, tone: "bg-info-soft text-info" },
};

/*
 * Actions, fields and values are open lists on the server (a new one may arrive any day), so they are
 * looked up in the messages and fall back instead of failing.
 */
const texts = adminMessages.Audit;
const lookup = (table: Record<string, string>, key: string): string | undefined => (Object.hasOwn(table, key) ? table[key] : undefined);
const orderStatuses: Record<string, string> = adminMessages.Orders.status;
const isOrderStatus = (value: unknown): value is keyof typeof orderStatusTone => typeof value === "string" && Object.hasOwn(orderStatusTone, value);

const subjectName = (log: AuditLog) => lookup(texts.subject, log.subject_type) ?? log.subject_type;
const fieldName = (field: string) => lookup(texts.field, field) ?? field;

/** "prices.manage" -> "الأسعار" (an access.denied row's ability, REQ14 1), from the staff page's names. */
const abilityNames: Record<string, Record<string, string>> = adminMessages.Staff.abilities.names;
function abilityName(value: string): string | undefined {
  const [group, name] = value.split(".");
  if (!group || !name || !Object.hasOwn(abilityNames, group)) return undefined;
  return lookup(abilityNames[group] as Record<string, string>, name);
}

/** A value in one short line: codes in Arabic, yes / no, a dash for nothing. */
function valueText(value: unknown): string {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "boolean") return value ? texts.yes : texts.no;
  if (typeof value === "number") return String(value);
  if (typeof value === "string") return lookup(orderStatuses, value) ?? lookup(texts.value, value) ?? abilityName(value) ?? value;
  if (Array.isArray(value)) return value.map(valueText).join("، ");
  return JSON.stringify(value);
}

/**
 * The audit log (SRS §6.13), owner's design: one white card, rows under day headings (today,
 * yesterday, then the date), newest first. Back-to-back rows of the same person, action and kind of
 * item within 10 minutes read as one row that opens to the single ones. "Show more" adds 50 rows.
 */
export function AuditFeed({
  initial,
  total,
  query,
  today,
  yesterday,
}: {
  initial: AuditLog[];
  total: number;
  query: AuditApiQuery;
  today: string;
  yesterday: string;
}) {
  const t = useTranslations("Audit");
  const [logs, setLogs] = useState(initial);
  const [nextPage, setNextPage] = useState(1 + AUDIT_PAGES_PER_LOAD);
  const more = useMoreAuditLogs(query);

  // Days in order, each with its bundles.
  const days: { day: string; groups: AuditLog[][] }[] = [];
  for (const log of logs) {
    const day = damascusDayOf(log.created_at);
    const last = days.at(-1);
    if (last?.day === day) last.groups.push([log]);
    else days.push({ day, groups: [[log]] });
  }
  for (const entry of days) entry.groups = bundle(entry.groups.flat());

  const heading = (day: string, sample: string) => (day === today ? t("today") : day === yesterday ? t("yesterday") : formatDayMonth(sample));

  return (
    <div className="space-y-3">
      <div className="overflow-hidden rounded-xl border border-line bg-card">
        {days.map(({ day, groups }) => (
          <section key={day} aria-label={heading(day, groups[0]?.[0]?.created_at ?? day)}>
            <h2 className="border-b border-line bg-row-hover px-4 py-1.5 text-xs font-bold text-chip-ink">
              {heading(day, groups[0]?.[0]?.created_at ?? day)}
            </h2>
            <ul className="divide-y divide-line border-b border-line last:border-b-0">
              {groups.map((group) => (
                <li key={group[0]?.id}>{group.length > 1 ? <BundleRow logs={group} /> : group[0] ? <AuditRow log={group[0]} /> : null}</li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      {more.isError ? (
        <p role="alert" className="text-sm text-danger">
          {t("moreError")}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Legend />
        {logs.length < total ? (
          <Button
            type="button"
            variant="outline"
            className="h-10 rounded-lg px-4"
            loading={more.isPending}
            onClick={() =>
              more.mutate(nextPage, {
                onSuccess: (rows) => {
                  // A row that arrived twice (new rows pushed the pages) is shown once.
                  setLogs((list) => {
                    const seen = new Set(list.map((row) => row.id));
                    return [...list, ...rows.filter((row) => !seen.has(row.id))];
                  });
                  setNextPage((page) => page + AUDIT_PAGES_PER_LOAD);
                },
              })
            }
          >
            {t("more", { shown: logs.length, total })}
          </Button>
        ) : null}
      </div>
    </div>
  );
}

/** The four kinds, under the list. */
function Legend() {
  const t = useTranslations("Audit.kind");
  return (
    <ul aria-label={t("label")} className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-soft-foreground">
      {(Object.keys(kinds) as AuditKind[]).map((kind) => {
        const { icon: Icon, tone } = kinds[kind];
        return (
          <li key={kind} className="flex items-center gap-1.5">
            <span className={cn("flex size-4.5 items-center justify-center rounded", tone)}>
              <Icon className="size-3" aria-hidden />
            </span>
            {t(kind)}
          </li>
        );
      })}
    </ul>
  );
}

/** The server's kind (REQ13 25); our own grouping only for an older row without one. */
const kindOfLog = (log: Pick<AuditLog, "action" | "kind">): AuditKind => log.kind ?? kindOf(log.action);

function KindSquare({ log }: { log: Pick<AuditLog, "action" | "kind"> }) {
  const { icon: Icon, tone } = kinds[kindOfLog(log)];
  return (
    <span className={cn("mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg", tone)}>
      <Icon className="size-4" aria-hidden />
    </span>
  );
}

/** "ألغى الطلب": the action's sentence, or "عدّل {النوع}" for one the messages do not know yet. */
function useVerb(log: AuditLog): string {
  const t = useTranslations("Audit");
  // A cancel for fraud says so (the order's owner gets blocked with it, SRS §6.6).
  if (log.action === "order.cancel" && log.after?.is_fraud === true) return t("verbFraud");
  const verb = lookup(texts.verb, verbKey(log.action));
  if (verb) return verb;
  reportMissingVerb(log.action);
  return t("verbFallback", { type: subjectName(log) });
}

/**
 * The item: its name (REQ13 23), or "#12" for an older row without one; a link when it has a page,
 * grey without one (deleted, or no page).
 */
function Subject({ log }: { log: AuditLog }) {
  if (log.subject_label == null && log.subject_id == null) return null;
  const href = subjectHref(log);
  const label = log.subject_label ? <bdi>«{log.subject_label}»</bdi> : <bdi className="tabular-nums">#{log.subject_id}</bdi>;
  return href ? (
    <Link href={href} onClick={(event) => event.stopPropagation()} className="font-semibold text-primary hover:underline">
      {label}
    </Link>
  ) : (
    <span className="text-soft-foreground">{label}</span>
  );
}

function Time({ date }: { date: string }) {
  return (
    <time dateTime={date} title={formatDateTime(date)} className="shrink-0 pt-0.5 text-xs text-soft-foreground tabular-nums">
      {formatTime(date)}
    </time>
  );
}

const summaryClass =
  "flex cursor-pointer list-none items-start gap-3 px-4 py-3 transition-colors duration-150 select-none hover:bg-row-hover focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset [&::-webkit-details-marker]:hidden";

/** One action: the sentence, the change in short, the time; opens to every detail. */
function AuditRow({ log, nested = false }: { log: AuditLog; nested?: boolean }) {
  const t = useTranslations("Audit");
  const verb = useVerb(log);

  return (
    <details className="group">
      <summary className={cn(summaryClass, nested && "px-3")}>
        <KindSquare log={log} />
        <div className="min-w-0 flex-1">
          <p className="text-sm/6">
            <span className="font-bold">{log.actor?.name ?? t("system")}</span> {verb} <Subject log={log} />
          </p>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-soft-foreground">
            <Badge tone="neutral" className="h-5 px-2 text-[0.6875rem]">
              {subjectName(log)}
            </Badge>
            <ChangeSummary log={log} />
          </div>
        </div>
        <Time date={log.created_at} />
        <ChevronDown className="mt-1 size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-open:rotate-180" aria-hidden />
      </summary>
      <Details log={log} />
    </details>
  );
}

/** Several back-to-back actions of one kind: "عدّل المنتج · 3 مرات #4، #9، #12", opening to each one. */
function BundleRow({ logs }: { logs: AuditLog[] }) {
  const t = useTranslations("Audit");
  // A bundle always holds two rows or more.
  const first = logs[0] as AuditLog;
  const verb = useVerb(first);
  const subjects = logs.filter((log) => log.subject_id != null).filter((log, index, list) => list.findIndex((other) => other.subject_id === log.subject_id) === index);

  return (
    <details className="group">
      <summary className={summaryClass}>
        <KindSquare log={first} />
        <div className="min-w-0 flex-1">
          <p className="text-sm/6">
            <span className="font-bold">{first.actor?.name ?? t("system")}</span> {verb}{" "}
            <span className="text-soft-foreground">· {t("times", { count: logs.length })}</span>
          </p>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-soft-foreground">
            <Badge tone="neutral" className="h-5 px-2 text-[0.6875rem]">
              {subjectName(first)}
            </Badge>
            {subjects.map((log, index) => (
              <span key={log.id}>
                <Subject log={log} />
                {index < subjects.length - 1 ? "،" : null}
              </span>
            ))}
          </div>
        </div>
        <Time date={first.created_at} />
        <ChevronDown className="mt-1 size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-open:rotate-180" aria-hidden />
      </summary>
      <ul className="divide-y divide-line border-t border-line bg-tab-count/60 ps-10">
        {logs.map((log) => (
          <li key={log.id}>
            <AuditRow log={log} nested />
          </li>
        ))}
      </ul>
    </details>
  );
}

/**
 * The change in one line: a status move shows the new status in its colour; short fields as
 * "field: old ← new" (two at most, then "and n more"); a long text as "changed X" with its difference.
 */
function ChangeSummary({ log }: { log: AuditLog }) {
  const t = useTranslations("Audit");
  const before = log.before ?? {};
  const after = log.after ?? {};
  const { short, long } = summaryFields(log);
  const parts: React.ReactNode[] = [];

  if (Object.hasOwn(after, "status") && kindOfLog(log) === "status") {
    const status = after.status;
    parts.push(
      <span key="status" className="inline-flex items-center gap-1">
        {fieldName("status")}:{" "}
        <span className={cn("rounded-full px-2 py-px font-semibold", isOrderStatus(status) ? orderStatusTone[status] : "bg-tab-count text-chip-ink")}>
          {valueText(status)}
        </span>
      </span>,
    );
  }

  const shown = short.filter((field) => !(field === "status" && parts.length));
  for (const field of shown.slice(0, 2)) {
    const hadBefore = Object.hasOwn(before, field);
    const hasAfter = Object.hasOwn(after, field);
    parts.push(
      <span key={field} className="min-w-0">
        {fieldName(field)}:{" "}
        {hadBefore && hasAfter ? (
          <>
            <del className="decoration-soft-foreground/60">{valueText(before[field])}</del> ← <span className="font-semibold text-foreground">{valueText(after[field])}</span>
          </>
        ) : (
          <span className="font-semibold text-foreground">{valueText(hasAfter ? after[field] : before[field])}</span>
        )}
      </span>,
    );
  }
  if (shown.length > 2) parts.push(<span key="more">{t("moreChanges", { count: shown.length - 2 })}</span>);

  for (const field of long) parts.push(<LongChange key={field} log={log} field={field} />);

  return parts.length ? <>{parts}</> : null;
}

/** "غيّر الوصف بالعربية · عرض الفرق": the lines removed in red and added in green, in a dialog. */
function LongChange({ log, field }: { log: AuditLog; field: string }) {
  const t = useTranslations("Audit.diff");
  const [open, setOpen] = useState(false);
  const lines = open ? lineDiff(textLines(log.before?.[field]), textLines(log.after?.[field])) : [];

  return (
    <span className="inline-flex items-center gap-1.5">
      {t("changed", { field: fieldName(field) })}
      <button
        type="button"
        onClick={(event) => {
          // Inside the row's summary: open the dialog, do not open or close the row.
          event.preventDefault();
          event.stopPropagation();
          setOpen(true);
        }}
        className="rounded font-semibold text-primary hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        {t("show")}
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{t("title", { field: fieldName(field) })}</DialogTitle>
            <DialogDescription>{t("text")}</DialogDescription>
          </DialogHeader>
          {lines.length ? (
            <ol className="grid gap-px overflow-hidden rounded-lg border border-line text-sm/6">
              {lines.map((line, index) => (
                <li
                  key={index}
                  className={cn(
                    "flex gap-2 px-3 py-1 break-words",
                    line.kind === "added" && "bg-success-soft text-success",
                    line.kind === "removed" && "bg-danger-soft text-danger line-through decoration-danger/50",
                  )}
                >
                  <span aria-hidden className="w-3 shrink-0 font-bold">
                    {line.kind === "added" ? "+" : line.kind === "removed" ? "−" : ""}
                  </span>
                  <span className="sr-only">{line.kind === "same" ? "" : t(line.kind)}</span>
                  <bdi className="min-w-0">{line.text}</bdi>
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-sm text-soft-foreground">{t("empty")}</p>
          )}
        </DialogContent>
      </Dialog>
    </span>
  );
}

/** Opened row: the full time, the IP, and every changed field as field / before / after. */
function Details({ log }: { log: AuditLog }) {
  const t = useTranslations("Audit");
  const fields = changedFields(log);
  const before = log.before ?? null;
  const after = log.after ?? null;
  const columns = before && after ? (["before", "after"] as const) : before ? (["before"] as const) : (["after"] as const);

  return (
    <div className="space-y-3 border-t border-line bg-tab-count/60 px-4 py-3 text-sm">
      <dl className="flex flex-wrap gap-x-6 gap-y-1">
        <div className="flex gap-1.5">
          <dt className="text-soft-foreground">{t("when")}</dt>
          <dd>{formatDateTime(log.created_at)}</dd>
        </div>
        <div className="flex gap-1.5">
          <dt className="text-soft-foreground">{t("ip")}</dt>
          <dd dir="ltr" className="font-mono text-xs/5">
            {log.ip ?? "—"}
          </dd>
        </div>
        {log.user_agent ? (
          <div className="flex min-w-0 gap-1.5">
            <dt className="shrink-0 text-soft-foreground">{t("device")}</dt>
            <dd dir="ltr" className="min-w-0 truncate font-mono text-xs/5" title={log.user_agent}>
              {log.user_agent}
            </dd>
          </div>
        ) : null}
        <div className="flex gap-1.5">
          <dt className="text-soft-foreground">{t("actionLabel")}</dt>
          <dd dir="ltr" className="font-mono text-xs/5">
            {log.action}
          </dd>
        </div>
      </dl>
      {fields.length ? (
        <div className="overflow-x-auto rounded-lg border border-line bg-card">
          <table className="w-full table-fixed border-collapse text-sm">
            <thead>
              <tr className="border-b border-line text-soft-foreground">
                <th scope="col" className="w-[30%] px-3 py-2 text-start font-medium">
                  {t("changes.field")}
                </th>
                {columns.map((column) => (
                  <th key={column} scope="col" className="px-3 py-2 text-start font-medium">
                    {columns.length === 2 ? t(`changes.${column}`) : t("changes.value")}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {fields.map((field) => (
                <tr key={field} className="align-top">
                  <th scope="row" className="px-3 py-2 text-start font-medium break-words">
                    {fieldName(field)}
                  </th>
                  {columns.map((column) => (
                    <td key={column} className="px-3 py-2 break-words">
                      <bdi className="line-clamp-6 whitespace-pre-line">
                        {longFields.has(field)
                          ? textLines((column === "before" ? before : after)?.[field]).join("\n") || "—"
                          : valueText((column === "before" ? before : after)?.[field])}
                      </bdi>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  );
}
