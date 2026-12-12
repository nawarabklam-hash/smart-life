"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { ChevronDown, SlidersHorizontal, X } from "lucide-react";
import { Button, buttonVariants } from "@/components/admin/ui/button";
import { Input } from "@/components/admin/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/admin/ui/native-select";
import { cn } from "@/lib/utils";
import { auditFilterKeys, auditHref, auditTypes, parseAuditQuery, type AuditQuery } from "../schemas";

export type AuditActor = { id: number; name: string };

const fieldClass = "h-10 rounded-lg bg-background";
const selectClass = "w-full [&_select]:h-10 [&_select]:rounded-lg [&_select]:bg-background";

/**
 * The audit log's filters (SRS §6.13): who did it, the item type and the dates. A plain GET form,
 * so it works before the JS loads. With JS, submitting builds a clean URL and goes back to page 1.
 * Closed on phones until a filter is active, like the orders list.
 */
export function AuditFilters({ query, actors }: { query: AuditQuery; actors: AuditActor[] }) {
  const t = useTranslations("Audit");
  const router = useRouter();
  const active = auditFilterKeys.filter((key) => query[key] !== undefined).length;

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = Object.fromEntries(
      [...new FormData(event.currentTarget)].map(([key, value]) => [key, typeof value === "string" ? value : ""]),
    );
    router.push(auditHref({ ...parseAuditQuery(values), page: 1 }));
  }

  return (
    <form action="/admin/audit" onSubmit={onSubmit}>
      <details open={active > 0} className="group rounded-xl ring-1 ring-foreground/10">
        <summary className="flex h-11 cursor-pointer list-none items-center gap-2 rounded-xl px-3 text-sm font-medium select-none hover:bg-muted/60 [&::-webkit-details-marker]:hidden">
          <SlidersHorizontal className="size-4.5 text-primary" aria-hidden />
          {t("filters")}
          {active > 0 ? (
            <span className="flex size-5 items-center justify-center rounded-full bg-primary text-[0.6875rem] font-bold text-primary-foreground">
              {active}
            </span>
          ) : null}
          <ChevronDown
            className="ms-auto size-5 text-muted-foreground transition-transform duration-200 group-open:rotate-180"
            aria-hidden
          />
        </summary>

        <div className="grid gap-3 border-t p-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="grid gap-1.5 text-sm font-medium">
            {t("filter.actor")}
            <NativeSelect name="actor" defaultValue={query.actor ?? ""} className={selectClass}>
              <NativeSelectOption value="">{t("any")}</NativeSelectOption>
              {actors.map((actor) => (
                <NativeSelectOption key={actor.id} value={actor.id}>
                  {actor.name}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </label>
          <label className="grid gap-1.5 text-sm font-medium">
            {t("filter.type")}
            <NativeSelect name="type" defaultValue={query.type ?? ""} className={selectClass}>
              <NativeSelectOption value="">{t("any")}</NativeSelectOption>
              {auditTypes.map((type) => (
                <NativeSelectOption key={type} value={type}>
                  {t(`type.${type}`)}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </label>
          <label className="grid gap-1.5 text-sm font-medium">
            {t("filter.from")}
            <Input type="date" name="from" defaultValue={query.from} className={fieldClass} />
          </label>
          <label className="grid gap-1.5 text-sm font-medium">
            {t("filter.to")}
            <Input type="date" name="to" defaultValue={query.to} className={fieldClass} />
          </label>

          <div className="flex gap-2 sm:col-span-2 lg:col-span-4">
            <Button type="submit" className="h-10 flex-1 rounded-lg sm:flex-none sm:px-6">
              {t("apply")}
            </Button>
            {active > 0 ? (
              <Link href="/admin/audit" className={cn(buttonVariants({ variant: "outline" }), "h-10 gap-1.5 rounded-lg px-4")}>
                <X className="size-4" aria-hidden />
                {t("clear")}
              </Link>
            ) : null}
          </div>
        </div>
      </details>
    </form>
  );
}
