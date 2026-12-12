import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import {
  BadgeDollarSign,
  FolderTree,
  Images,
  MapPinned,
  Package,
  ReceiptText,
  Settings,
  Store,
  TicketPercent,
  UserCog,
  UsersRound,
  X,
} from "lucide-react";
import { adminMessages, adminT } from "@/features/admin/i18n";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { subjectHref, type AuditLog, type AuditType } from "../schemas";

/** Icon and colour per type: the same icons as the sidebar. Every tone passes 4.5:1 (admin.css). */
const types: Record<AuditType, { icon: LucideIcon; tone: string }> = {
  order: { icon: ReceiptText, tone: "bg-sidebar-accent text-info" },
  product: { icon: Package, tone: "bg-muted text-foreground" },
  price: { icon: BadgeDollarSign, tone: "bg-success-soft text-success" },
  catalog: { icon: FolderTree, tone: "bg-muted text-foreground" },
  trader: { icon: Store, tone: "bg-warning-soft text-warning" },
  customer: { icon: UsersRound, tone: "bg-warning-soft text-warning" },
  coupon: { icon: TicketPercent, tone: "bg-muted text-foreground" },
  content: { icon: Images, tone: "bg-muted text-foreground" },
  location: { icon: MapPinned, tone: "bg-muted text-foreground" },
  staff: { icon: UserCog, tone: "bg-danger-soft text-danger" },
  settings: { icon: Settings, tone: "bg-danger-soft text-danger" },
};

/*
 * Actions, fields and values are open lists on the server (a new one may arrive any day), so they
 * are looked up in the messages and fall back to the raw code instead of failing.
 */
const texts = adminMessages.Audit;
const lookup = (table: Record<string, string>, key: string): string | undefined => (Object.hasOwn(table, key) ? table[key] : undefined);
const orderStatuses: Record<string, string> = adminMessages.Orders.status;

/**
 * The audit log rows (SRS §6.13), newest first: type, action, who and when, the item (a link when it
 * has a page), and the changed fields as field / before / after, closed until opened.
 */
export function AuditList({ logs }: { logs: AuditLog[] }) {
  return (
    <ul className="space-y-3">
      {logs.map((log) => (
        <AuditRow key={log.id} log={log} />
      ))}
    </ul>
  );
}

function AuditRow({ log }: { log: AuditLog }) {
  const t = adminT("Audit");
  const { icon: Icon, tone } = types[log.type];
  const href = subjectHref(log);
  const subject = `${lookup(texts.subject, log.subject_type) ?? log.subject_type}${log.subject_id != null ? ` #${log.subject_id}` : ""}`;
  const action = lookup(texts.action, log.action.replaceAll(".", "_"));

  return (
    <li className="rounded-xl p-4 ring-1 ring-foreground/10">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <span className={cn("inline-flex h-6 shrink-0 items-center gap-1 rounded-full px-2.5 text-xs/none font-semibold", tone)}>
          <Icon className="size-3.5" aria-hidden />
          {t(`type.${log.type}`)}
        </span>
        <p className="min-w-48 flex-1 font-semibold">
          {action ?? (
            <bdi dir="ltr" className="font-mono text-sm">
              {log.action}
            </bdi>
          )}
        </p>
        <time dateTime={log.created_at} className="ms-auto text-sm text-soft-foreground">
          {formatDateTime(log.created_at)}
        </time>
      </div>

      <dl className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm">
        <div className="flex gap-1.5">
          <dt className="text-soft-foreground">{t("actor")}</dt>
          <dd className="font-medium">{log.actor?.name ?? t("system")}</dd>
        </div>
        <div className="flex gap-1.5">
          <dt className="text-soft-foreground">{t("subjectLabel")}</dt>
          <dd>
            {href ? (
              <Link href={href} className="font-medium text-primary hover:underline">
                {subject}
              </Link>
            ) : (
              subject
            )}
          </dd>
        </div>
        {log.ip ? (
          <div className="flex gap-1.5">
            <dt className="text-soft-foreground">{t("ip")}</dt>
            <dd dir="ltr" className="font-mono text-xs/5">
              {log.ip}
            </dd>
          </div>
        ) : null}
      </dl>

      <Changes log={log} />
    </li>
  );
}

/** Field / before / after. A new item has no "before" and a deleted one no "after" (contract, T28). */
function Changes({ log }: { log: AuditLog }) {
  const t = adminT("Audit");
  const before = log.before ?? null;
  const after = log.after ?? null;
  const fields = [...new Set([...Object.keys(before ?? {}), ...Object.keys(after ?? {})])];
  if (fields.length === 0) return null;

  const columns = before && after ? (["before", "after"] as const) : before ? (["before"] as const) : (["after"] as const);
  const heading = (column: "before" | "after") => (columns.length === 2 ? t(`changes.${column}`) : t("changes.value"));

  return (
    <details className="group mt-3 rounded-lg bg-muted/50">
      {/* Open, the same row says "hide" and shows an X at its end: a click anywhere on it closes the table. */}
      <summary className="flex h-10 cursor-pointer list-none items-center gap-2 rounded-lg px-3 text-sm font-medium text-primary select-none hover:bg-muted [&::-webkit-details-marker]:hidden">
        <span className="group-open:hidden">{t("changes.show", { count: fields.length })}</span>
        <span className="hidden group-open:inline">{t("changes.hide")}</span>
        <span className="ms-auto hidden size-7 items-center justify-center rounded-full bg-background text-foreground ring-1 ring-foreground/10 group-open:flex">
          <X className="size-4" aria-hidden />
        </span>
      </summary>
      <div className="overflow-x-auto px-3 pb-3">
        <table className="w-full table-fixed border-collapse text-sm">
          <thead>
            <tr className="text-start text-soft-foreground">
              <th scope="col" className="w-[30%] py-2 pe-2 text-start font-medium">
                {t("changes.field")}
              </th>
              {columns.map((column) => (
                <th key={column} scope="col" className="py-2 pe-2 text-start font-medium">
                  {heading(column)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-foreground/10">
            {fields.map((field) => (
              <tr key={field} className="align-top">
                <th scope="row" className="py-2 pe-2 text-start font-medium break-words">
                  {lookup(texts.field, field) ?? (
                    <bdi dir="ltr" className="font-mono text-xs">
                      {field}
                    </bdi>
                  )}
                </th>
                {columns.map((column) => (
                  <td key={column} className="py-2 pe-2 break-words">
                    <Value field={field} value={(column === "before" ? before : after)?.[field]} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

/** One value as the owner reads it: known codes in Arabic, the rest as sent. */
function Value({ field, value }: { field: string; value: unknown }) {
  const t = adminT("Audit");
  if (value === null || value === undefined || value === "") return <span className="text-soft-foreground">—</span>;
  if (typeof value === "boolean") return <>{value ? t("yes") : t("no")}</>;
  if (typeof value === "number") return <span className="tabular-nums">{value}</span>;

  if (typeof value === "string") {
    if (field === "color_hex" && /^#[0-9a-f]{6}$/i.test(value)) {
      return (
        <span className="inline-flex items-center gap-1.5">
          {/* The one inline style allowed: a colour from API data (CLAUDE.md, Design). */}
          <span className="size-4 rounded-full ring-1 ring-foreground/15" style={{ backgroundColor: value }} aria-hidden />
          <bdi dir="ltr" className="font-mono text-xs">
            {value}
          </bdi>
        </span>
      );
    }
    const known = lookup(orderStatuses, value) ?? lookup(texts.value, value);
    if (known && (field === "status" || field === "cancelled_by" || field === "source" || field === "scope" || field === "mode" || field === "display")) {
      return <>{known}</>;
    }
    return <bdi className="whitespace-pre-line">{value}</bdi>;
  }

  if (field === "ids" && Array.isArray(value)) {
    return (
      <bdi dir="ltr" className="font-mono text-xs break-all">
        {value.join(", ")}
      </bdi>
    );
  }
  return (
    <bdi dir="ltr" className="font-mono text-xs break-all">
      {JSON.stringify(value)}
    </bdi>
  );
}
