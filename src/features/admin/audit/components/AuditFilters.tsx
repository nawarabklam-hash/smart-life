"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Search, X } from "lucide-react";
import { DateField } from "@/components/admin/DateField";
import { NativeSelect, NativeSelectOption } from "@/components/admin/ui/native-select";
import { cn } from "@/lib/utils";
import { Input } from "@/components/admin/ui/input";
import { auditHref, auditKinds, auditPeriods, auditTypes, isAuditFiltered, type AuditPeriod, type AuditQuery } from "../schemas";

export type AuditActor = { id: number; name: string };

const selectClass = "min-w-0 [&_select]:h-10 [&_select]:rounded-lg [&_select]:bg-card";

/**
 * The audit log's filters (owner's design): always shown, one row that wraps on phones. Who, the kind
 * of item and the period apply as soon as they change; a custom period shows two dates. Everything
 * lives in the URL (the staff page links ?actor={id}).
 */
export function AuditFilters({ query, actors }: { query: AuditQuery; actors: AuditActor[] }) {
  const t = useTranslations("Audit");
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  // The search box follows the URL when that changes ("clear", back). The fields stay the same ones
  // while the list loads, so none loses the focus.
  const [text, setText] = useState(query.q ?? "");
  const [seen, setSeen] = useState(query.q);
  if (seen !== query.q) {
    setSeen(query.q);
    setText(query.q ?? "");
  }
  // What is typed in the search goes along with any other filter.
  const go = (next: Partial<AuditQuery>) => startTransition(() => router.push(auditHref({ ...query, q: text.trim() || undefined, ...next })));

  return (
    <div role="search" aria-label={t("filters")} aria-busy={pending} className={cn("flex flex-wrap items-end gap-2 transition-opacity", pending && "opacity-70")}>
      {/* Search by the item's name (REQ13 24): applied on Enter, so each letter is not a request. */}
      <form
        className="grid min-w-0 flex-1 basis-56 gap-1 text-xs font-medium text-soft-foreground"
        onSubmit={(event) => {
          event.preventDefault();
          go({});
        }}
      >
        <label htmlFor="audit-q">{t("filter.q")}</label>
        <div className="relative">
          <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-soft-foreground" aria-hidden />
          <Input
            id="audit-q"
            type="search"
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder={t("filter.qPlaceholder")}
            maxLength={100}
            enterKeyHint="search"
            className="h-10 rounded-lg bg-card ps-9 text-sm"
          />
        </div>
      </form>
      <label className="grid gap-1 text-xs font-medium text-soft-foreground">
        {t("filter.actor")}
        <NativeSelect value={query.actor ?? ""} onChange={(event) => go({ actor: event.target.value ? Number(event.target.value) : undefined })} className={selectClass}>
          <NativeSelectOption value="">{t("anyActor")}</NativeSelectOption>
          {actors.map((actor) => (
            <NativeSelectOption key={actor.id} value={actor.id}>
              {actor.name}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </label>
      <label className="grid gap-1 text-xs font-medium text-soft-foreground">
        {t("filter.type")}
        <NativeSelect value={query.type ?? ""} onChange={(event) => go({ type: (event.target.value || undefined) as AuditQuery["type"] })} className={selectClass}>
          <NativeSelectOption value="">{t("anyType")}</NativeSelectOption>
          {auditTypes.map((type) => (
            <NativeSelectOption key={type} value={type}>
              {t(`type.${type}`)}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </label>
      <label className="grid gap-1 text-xs font-medium text-soft-foreground">
        {t("filter.kind")}
        <NativeSelect value={query.kind ?? ""} onChange={(event) => go({ kind: (event.target.value || undefined) as AuditQuery["kind"] })} className={selectClass}>
          <NativeSelectOption value="">{t("anyKind")}</NativeSelectOption>
          {auditKinds.map((kind) => (
            <NativeSelectOption key={kind} value={kind}>
              {t(`kind.${kind}`)}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </label>
      <label className="grid gap-1 text-xs font-medium text-soft-foreground">
        {t("filter.period")}
        <NativeSelect value={query.period} onChange={(event) => go({ period: event.target.value as AuditPeriod, from: undefined, to: undefined })} className={selectClass}>
          {auditPeriods.map((period) => (
            <NativeSelectOption key={period} value={period}>
              {t(`period.${period}`)}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </label>
      {query.period === "custom" ? (
        <>
          <div className="grid gap-1 text-xs font-medium text-soft-foreground">
            {t("filter.from")}
            <DateField key={query.from} name="from" defaultValue={query.from} onChange={(from) => go({ from: from || undefined })} />
          </div>
          <div className="grid gap-1 text-xs font-medium text-soft-foreground">
            {t("filter.to")}
            <DateField key={query.to} name="to" defaultValue={query.to} onChange={(to) => go({ to: to || undefined })} />
          </div>
        </>
      ) : null}
      {isAuditFiltered(query) ? (
        <Link href="/admin/audit" onClick={() => setText("")} className="flex h-10 items-center gap-1 rounded-lg px-2 text-sm font-medium text-primary hover:underline">
          <X className="size-4" aria-hidden />
          {t("clear")}
        </Link>
      ) : null}
    </div>
  );
}
