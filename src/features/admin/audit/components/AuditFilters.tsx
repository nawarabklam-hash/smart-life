"use client";

import { useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { X } from "lucide-react";
import { DateField } from "@/components/admin/DateField";
import { NativeSelect, NativeSelectOption } from "@/components/admin/ui/native-select";
import { cn } from "@/lib/utils";
import { auditHref, auditPeriods, auditTypes, isAuditFiltered, type AuditPeriod, type AuditQuery } from "../schemas";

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

  const go = (next: Partial<AuditQuery>) => startTransition(() => router.push(auditHref({ ...query, ...next })));

  return (
    <div role="search" aria-label={t("filters")} aria-busy={pending} className={cn("flex flex-wrap items-end gap-2 transition-opacity", pending && "opacity-70")}>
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
            <DateField name="from" defaultValue={query.from} onChange={(from) => go({ from: from || undefined })} />
          </div>
          <div className="grid gap-1 text-xs font-medium text-soft-foreground">
            {t("filter.to")}
            <DateField name="to" defaultValue={query.to} onChange={(to) => go({ to: to || undefined })} />
          </div>
        </>
      ) : null}
      {isAuditFiltered(query) ? (
        <Link href="/admin/audit" className="flex h-10 items-center gap-1 rounded-lg px-2 text-sm font-medium text-primary hover:underline">
          <X className="size-4" aria-hidden />
          {t("clear")}
        </Link>
      ) : null}
    </div>
  );
}
