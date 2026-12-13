"use client";

import { Fragment } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { createColumnHelper, flexRender, getCoreRowModel, useReactTable, type Row } from "@tanstack/react-table";
import { InitialAvatar } from "@/components/admin/InitialAvatar";
import { OrderStatusBadge } from "@/components/admin/OrderStatusBadge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/admin/ui/table";
import { formatDate, formatPrice, formatSyp, formatTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { AdminOrderListItem } from "../schemas";
import { NextStepButton } from "./NextStepButton";

const column = createColumnHelper<AdminOrderListItem>();

const orderHref = (id: number) => `/admin/orders/${id}`;
const isCancelled = (order: AdminOrderListItem) => order.status === "CANCELLED";

/** Order number in the admin's mono face (owner's choice), isolated so "SL-10001" never flips in RTL. */
function OrderNumber({ number }: { number: string }) {
  return (
    <bdi dir="ltr" className="text-sm font-semibold tabular-nums">
      {number}
    </bdi>
  );
}

function Phone({ phone }: { phone: string }) {
  return (
    <bdi dir="ltr" className="justify-self-start text-[0.8125rem] text-soft-foreground tabular-nums">
      {phone}
    </bdi>
  );
}

/** A small "wholesale" tag: retail is the usual case and needs no mark. */
function WholesaleTag({ order }: { order: AdminOrderListItem }) {
  const t = useTranslations("Orders");
  if (order.type !== "wholesale") return null;
  return <span className="rounded-full bg-warning-soft px-2 py-[3px] text-xs/[1.4] font-semibold text-warning">{t("type.wholesale")}</span>;
}

/** Dollars first, then the order's own pounds below when it has them (FX1). A cancelled order's total is crossed out. */
function Total({ order }: { order: AdminOrderListItem }) {
  const t = useTranslations("Orders");
  const syp = formatSyp(order.total_syp);
  const cancelled = isCancelled(order);
  return (
    <span className="inline-grid justify-items-end gap-0.5 md:justify-items-start">
      <span dir="ltr" className={cn("font-latin font-semibold tabular-nums", cancelled ? "text-soft-foreground line-through" : "text-foreground")}>
        {formatPrice(order.total)}
      </span>
      {syp && !cancelled ? <bdi className="text-[0.8125rem] text-soft-foreground tabular-nums">{t("syp", { amount: syp })}</bdi> : null}
    </span>
  );
}

/** Rows grouped under their Damascus day, newest first as the server sends them. */
function byDay<T>(items: T[], date: (item: T) => string): { day: string; items: T[] }[] {
  const groups: { day: string; items: T[] }[] = [];
  for (const item of items) {
    const day = formatDate(date(item));
    const last = groups.at(-1);
    if (last?.day === day) last.items.push(item);
    else groups.push({ day, items: [item] });
  }
  return groups;
}

/**
 * The orders list (SRS §6.4): grouped by day, newest first. A table from md up (TanStack Table,
 * TD §8.3), cards on phones. Cancelled orders are greyed (text colour, not opacity, so it stays
 * readable) with the total crossed out. Paging, filters and sorting are the server's.
 */
export function OrdersTable({ orders }: { orders: AdminOrderListItem[] }) {
  // TanStack Table v8 returns functions the React Compiler cannot memoize safely: opt this one
  // component out, as the compiler's lint rule asks. Cheap here: at most 25 rows per page.
  "use no memo";
  const router = useRouter();
  const t = useTranslations("Orders");

  const columns = [
    column.accessor("number", {
      header: t("column.number"),
      // The real link (keyboard, middle-click, "open in new tab"); the whole row is clickable too.
      cell: (c) => (
        <div className="grid justify-items-start gap-1">
          <Link href={orderHref(c.row.original.id)} className="font-semibold text-primary underline-offset-4 hover:underline">
            <OrderNumber number={c.getValue()} />
          </Link>
          <OrderStatusBadge status={c.row.original.status} />
        </div>
      ),
    }),
    column.accessor("customer_name", {
      header: t("column.customer"),
      cell: (c) => (
        <div className="flex items-center gap-3">
          <InitialAvatar name={c.getValue()} className="size-9" />
          <div className="grid justify-items-start">
          <span className="flex items-center gap-1.5 font-medium">
            {c.getValue()}
            <WholesaleTag order={c.row.original} />
          </span>
          <Phone phone={c.row.original.customer_phone} />
        </div>
        </div>
      ),
    }),
    column.accessor("governorate_name", { header: t("column.governorate") }),
    column.accessor("payment_method", { header: t("column.payment"), cell: (c) => t(`payment.${c.getValue()}`) }),
    column.accessor("total", { header: t("column.total"), cell: (c) => <Total order={c.row.original} /> }),
    column.accessor("submitted_at", {
      header: t("column.time"),
      cell: (c) => <span className="text-sm text-soft-foreground tabular-nums">{formatTime(c.getValue())}</span>,
    }),
    // The next status in one tap (REQ8): only where the server allows it.
    column.display({
      id: "next",
      header: () => <span className="sr-only">{t("next.column")}</span>,
      cell: (c) => <NextStepButton order={c.row.original} />,
    }),
  ];

  // eslint-disable-next-line react-hooks/incompatible-library -- known and handled by "use no memo" above.
  const table = useReactTable({
    data: orders,
    columns,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
    manualFiltering: true,
    manualSorting: true,
  });
  const days = byDay(table.getRowModel().rows, (row: Row<AdminOrderListItem>) => row.original.submitted_at);
  const columnCount = columns.length;

  return (
    <>
      {/* Phones: one card per order under its day, the facts the owner scans first on top. */}
      <div className="space-y-4 md:hidden">
        {days.map(({ day, items }) => (
          <section key={day} aria-label={day} className="space-y-2">
            <h3 className="px-1 text-[0.8125rem] font-semibold text-soft-foreground">{day}</h3>
            <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-card">
              {items.map(({ original: order }) => {
                const cancelled = isCancelled(order);
                return (
                  <li key={order.id}>
                    <Link
                      href={orderHref(order.id)}
                      className="block p-4 transition-colors duration-150 hover:bg-row-hover focus-visible:bg-row-hover focus-visible:outline-none"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className={cn("flex items-center gap-1.5 truncate font-semibold", cancelled && "text-soft-foreground")}>
                            {order.customer_name}
                            <WholesaleTag order={order} />
                          </p>
                          <p className="mt-0.5 text-soft-foreground">
                            <OrderNumber number={order.number} /> · <span className="text-sm">{formatTime(order.submitted_at)}</span>
                          </p>
                        </div>
                        <OrderStatusBadge status={order.status} />
                      </div>
                      <div className="mt-3 flex items-end justify-between gap-3">
                        <div className="min-w-0 space-y-0.5 text-sm text-soft-foreground">
                          <p className="truncate">
                            {order.governorate_name} · {t(`payment.${order.payment_method}`)}
                          </p>
                          <Phone phone={order.customer_phone} />
                        </div>
                        <span className="text-[0.9375rem]">
                          <Total order={order} />
                        </span>
                      </div>
                    </Link>
                    {/* Outside the link: a button cannot sit inside a link. */}
                    <NextStepButton order={order} className="-mt-1 flex justify-end px-4 pb-4" />
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>

      {/* From md up: the table, a light header row per day. */}
      <div className="hidden overflow-hidden rounded-xl border border-line bg-card md:block">
        <Table>
          <TableHeader className="bg-table-head">
            {table.getHeaderGroups().map((group) => (
              <TableRow key={group.id} className="border-line hover:bg-transparent">
                {group.headers.map((header) => (
                  <TableHead key={header.id} className="h-11 px-4 text-start text-[0.8125rem] font-semibold text-soft-foreground">
                    {flexRender(header.column.columnDef.header, header.getContext())}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {days.map(({ day, items }) => (
              <Fragment key={day}>
                <TableRow className="border-line bg-page/60 hover:bg-page/60">
                  <TableCell colSpan={columnCount} className="px-4 py-2 text-[0.8125rem] font-semibold text-soft-foreground">
                    {day}
                  </TableCell>
                </TableRow>
                {items.map((row) => (
                  <TableRow
                    key={row.original.id}
                    onClick={(event) => {
                      // Clicks on the number's own link are handled by the link (the next-step button stops its own).
                      if ((event.target as HTMLElement).closest("a")) return;
                      router.push(orderHref(row.original.id));
                    }}
                    className={cn("cursor-pointer border-line transition-colors duration-150 hover:bg-row-hover", isCancelled(row.original) && "text-soft-foreground")}
                  >
                    {row.getVisibleCells().map((cell) => (
                      <TableCell key={cell.id} className="px-4 py-2.5 align-middle">
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </Fragment>
            ))}
          </TableBody>
        </Table>
      </div>
    </>
  );
}
