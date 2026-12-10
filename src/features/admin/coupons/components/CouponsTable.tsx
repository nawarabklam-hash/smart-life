"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { createColumnHelper, flexRender, getCoreRowModel, useReactTable } from "@tanstack/react-table";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/admin/ui/table";
import { formatCount, formatDate, formatPct } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Coupon } from "../schemas";
import { DeleteCoupon } from "./DeleteCoupon";

const column = createColumnHelper<Coupon>();
const couponHref = (id: number) => `/admin/coupons/${id}`;

function Code({ code }: { code: string }) {
  return (
    <bdi dir="ltr" className="font-mono text-[0.8125rem] font-semibold">
      {code}
    </bdi>
  );
}

function Pct({ pct }: { pct: string }) {
  return (
    <span dir="ltr" className="font-latin font-semibold tabular-nums">
      {formatPct(pct)}
    </span>
  );
}

function StatusBadge({ active }: { active: boolean }) {
  const t = useTranslations("Coupons");
  return (
    <span
      className={cn(
        "inline-flex h-6 shrink-0 items-center rounded-full px-2.5 text-xs/none font-semibold whitespace-nowrap",
        active ? "bg-success-soft text-success" : "bg-muted text-soft-foreground",
      )}
    >
      {active ? t("active") : t("inactive")}
    </span>
  );
}

/**
 * Delete from the list, only for a coupon nobody used: the server refuses to delete a used one,
 * which is turned off from its page instead. Clicks stay here: the row itself opens the coupon,
 * and React sends clicks from the dialog (a portal) up to the row.
 */
function RowDelete({ coupon }: { coupon: Coupon }) {
  if (coupon.uses_count !== 0) return null;
  return (
    <span onClick={(event) => event.stopPropagation()} className="inline-flex">
      <DeleteCoupon id={coupon.id} code={coupon.code ?? ""} compact />
    </span>
  );
}

/** Scope, period and uses as short texts, shared by the table and the cards. */
function useSummary() {
  const t = useTranslations("Coupons");
  return {
    scope: (coupon: Coupon) => (coupon.scope === "category" ? (coupon.category?.name_ar ?? t("scopeCategory")) : t("scopeAll")),
    period: (coupon: Coupon) => {
      const from = coupon.starts_at ? formatDate(coupon.starts_at) : null;
      const to = coupon.ends_at ? formatDate(coupon.ends_at) : null;
      if (from && to) return t("period.range", { from, to });
      if (from) return t("period.from", { date: from });
      if (to) return t("period.to", { date: to });
      return t("period.none");
    },
    uses: (coupon: Coupon) =>
      coupon.max_uses
        ? t("uses", { used: formatCount(coupon.uses_count), max: formatCount(coupon.max_uses) })
        : t("usesUnlimited", { used: formatCount(coupon.uses_count) }),
  };
}

/**
 * The coupons list (SRS §6.9): code, percentage, scope, period, uses (used of total) and status.
 * A table from `md`, cards below. Both read the same TanStack Table rows (TD §8.3).
 */
export function CouponsTable({ coupons }: { coupons: Coupon[] }) {
  "use no memo";
  const t = useTranslations("Coupons");
  const router = useRouter();
  const summary = useSummary();

  const columns = [
    column.accessor("code", { header: t("column.code"), cell: (c) => <Code code={c.getValue() ?? ""} /> }),
    column.accessor("pct", { header: t("column.pct"), cell: (c) => <Pct pct={c.getValue() ?? ""} /> }),
    column.display({ id: "scope", header: t("column.scope"), cell: (c) => summary.scope(c.row.original) }),
    column.display({ id: "period", header: t("column.period"), cell: (c) => summary.period(c.row.original) }),
    column.display({
      id: "uses",
      header: t("column.uses"),
      cell: (c) => <span className="tabular-nums">{summary.uses(c.row.original)}</span>,
    }),
    column.accessor("is_active", { header: t("column.status"), cell: (c) => <StatusBadge active={c.getValue() ?? false} /> }),
    column.display({
      id: "actions",
      header: () => <span className="sr-only">{t("column.actions")}</span>,
      cell: (c) => <RowDelete coupon={c.row.original} />,
    }),
  ];

  // eslint-disable-next-line react-hooks/incompatible-library -- known and handled by "use no memo" above.
  const table = useReactTable({ data: coupons, columns, getCoreRowModel: getCoreRowModel(), getRowId: (row) => String(row.id) });

  return (
    <>
      <div className="hidden overflow-hidden rounded-xl ring-1 ring-foreground/10 md:block">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((group) => (
              <TableRow key={group.id} className="bg-muted/50 hover:bg-muted/50">
                {group.headers.map((header) => (
                  <TableHead key={header.id} className="h-11 px-4 text-start text-soft-foreground">
                    {flexRender(header.column.columnDef.header, header.getContext())}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows.map((row) => (
              <TableRow
                key={row.id}
                className="cursor-pointer"
                onClick={() => router.push(couponHref(row.original.id))}
              >
                {row.getVisibleCells().map((cell, index) => (
                  <TableCell key={cell.id} className={cn("h-14 px-4", cell.column.id === "actions" && "w-14 py-0 pe-2 ps-0")}>
                    {index === 0 ? (
                      // The code is a real link: keyboard, middle click and "open in new tab" work.
                      <Link href={couponHref(row.original.id)} onClick={(event) => event.stopPropagation()} className="hover:underline">
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </Link>
                    ) : (
                      flexRender(cell.column.columnDef.cell, cell.getContext())
                    )}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <ul className="grid gap-3 md:hidden">
        {table.getRowModel().rows.map(({ original: coupon }) => (
          <li key={coupon.id} className="overflow-hidden rounded-xl ring-1 ring-foreground/10">
            <Link href={couponHref(coupon.id)} className="block p-4 transition-colors duration-300 hover:bg-muted/40">
              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-3">
                  <Code code={coupon.code ?? ""} />
                  <span className="text-[0.9375rem]">
                    <Pct pct={coupon.pct ?? ""} />
                  </span>
                </span>
                <StatusBadge active={coupon.is_active ?? false} />
              </div>
              <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1.5 border-t pt-3 text-sm">
                <dt className="text-soft-foreground">{t("column.scope")}</dt>
                <dd>{summary.scope(coupon)}</dd>
                <dt className="text-soft-foreground">{t("column.period")}</dt>
                <dd>{summary.period(coupon)}</dd>
                <dt className="text-soft-foreground">{t("column.uses")}</dt>
                <dd className="tabular-nums">{summary.uses(coupon)}</dd>
              </dl>
            </Link>
            {/* Outside the link: a button cannot sit inside one. */}
            {coupon.uses_count === 0 ? (
              <div className="flex justify-end border-t px-2 py-1">
                <RowDelete coupon={coupon} />
              </div>
            ) : null}
          </li>
        ))}
      </ul>
    </>
  );
}
