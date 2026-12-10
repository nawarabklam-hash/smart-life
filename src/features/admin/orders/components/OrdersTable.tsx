"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { createColumnHelper, flexRender, getCoreRowModel, useReactTable } from "@tanstack/react-table";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/admin/ui/table";
import { formatDateTime, formatPrice, formatSyp } from "@/lib/format";
import type { AdminOrderListItem } from "../schemas";
import { OrderStatusBadge } from "@/components/admin/OrderStatusBadge";

const column = createColumnHelper<AdminOrderListItem>();

const orderHref = (id: number) => `/admin/orders/${id}`;

/** Order number in the admin's mono face (owner's choice), isolated so "SL-10001" never flips in RTL. */
function OrderNumber({ number }: { number: string }) {
  return (
    <bdi dir="ltr" className="font-mono text-[0.8125rem] font-medium">
      {number}
    </bdi>
  );
}

function Phone({ phone }: { phone: string }) {
  return (
    <bdi dir="ltr" className="justify-self-start text-sm text-soft-foreground tabular-nums">
      {phone}
    </bdi>
  );
}

/** Dollars first, then the order's own pounds below when it has them (FX1; older orders have none). */
function Total({ order }: { order: Pick<AdminOrderListItem, "total" | "total_syp"> }) {
  const t = useTranslations("Orders");
  const syp = formatSyp(order.total_syp);
  return (
    <span className="inline-grid justify-items-end gap-0.5 xl:justify-items-start">
      <span dir="ltr" className="font-latin font-semibold text-foreground tabular-nums">
        {formatPrice(order.total)}
      </span>
      {syp ? (
        <bdi className="text-xs text-soft-foreground tabular-nums">{t("syp", { amount: syp })}</bdi>
      ) : null}
    </span>
  );
}

/**
 * The orders list (SRS §6.4): a table on wide screens (xl), cards below (one column on phones,
 * two on tablets). Both read the same TanStack Table rows (TD §8.3), so a column is defined once. Paging, filters and sorting are
 * the server's (newest first), so the table only renders what it is given.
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
        <Link href={orderHref(c.row.original.id)} className="text-primary underline-offset-4 hover:underline">
          <OrderNumber number={c.getValue()} />
        </Link>
      ),
    }),
    column.accessor("submitted_at", {
      header: t("column.date"),
      cell: (c) => <span className="text-sm text-soft-foreground">{formatDateTime(c.getValue())}</span>,
    }),
    // Name and phone share a cell (phone under the name), so the table fits next to the sidebar.
    column.accessor("customer_name", {
      header: t("column.customer"),
      cell: (c) => (
        <div className="grid">
          <span className="font-medium">{c.getValue()}</span>
          <Phone phone={c.row.original.customer_phone} />
        </div>
      ),
    }),
    column.accessor("governorate_name", { header: t("column.governorate") }),
    column.accessor("type", { header: t("column.type"), cell: (c) => t(`type.${c.getValue()}`) }),
    column.accessor("payment_method", { header: t("column.payment"), cell: (c) => t(`payment.${c.getValue()}`) }),
    column.accessor("total", { header: t("column.total"), cell: (c) => <Total order={c.row.original} /> }),
    column.accessor("status", { header: t("column.status"), cell: (c) => <OrderStatusBadge status={c.getValue()} /> }),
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
  const rows = table.getRowModel().rows;

  return (
    <>
      {/* Phones: one card per order, the facts the owner scans first on top. */}
      <ul className="grid gap-3 md:grid-cols-2 xl:hidden">
        {rows.map(({ original: order }) => (
          <li key={order.id}>
            <Link
              href={orderHref(order.id)}
              className="block rounded-xl p-4 ring-1 ring-foreground/10 transition-colors duration-300 hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate font-semibold">{order.customer_name}</p>
                <p className="mt-0.5 text-soft-foreground">
                  <OrderNumber number={order.number} />
                </p>
                <p className="text-sm text-soft-foreground">{formatDateTime(order.submitted_at)}</p>
              </div>
              <OrderStatusBadge status={order.status} />
            </div>
            <div className="mt-3 flex items-end justify-between gap-3 border-t pt-3">
              <div className="min-w-0 space-y-0.5 text-sm">
                <p className="truncate">
                  {order.governorate_name} · {t(`type.${order.type}`)} · {t(`payment.${order.payment_method}`)}
                </p>
                <Phone phone={order.customer_phone} />
              </div>
              <span className="text-[0.9375rem]">
                <Total order={order} />
              </span>
            </div>
            </Link>
          </li>
        ))}
      </ul>

      {/* From xl up (room for every column next to the sidebar): the full table. */}
      <div className="hidden overflow-hidden rounded-xl ring-1 ring-foreground/10 xl:block">
        <Table>
          <TableHeader className="bg-muted/60">
            {table.getHeaderGroups().map((group) => (
              <TableRow key={group.id} className="hover:bg-transparent">
                {group.headers.map((header) => (
                  <TableHead key={header.id} className="h-11 px-3 text-start text-[0.8125rem] font-semibold text-soft-foreground">
                    {flexRender(header.column.columnDef.header, header.getContext())}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow
                key={row.original.id}
                onClick={(event) => {
                  // Clicks on the number's own link are handled by the link.
                  if ((event.target as HTMLElement).closest("a")) return;
                  router.push(orderHref(row.original.id));
                }}
                className="cursor-pointer"
              >
                {row.getVisibleCells().map((cell) => (
                  <TableCell key={cell.id} className="px-3 py-3">
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </>
  );
}
