"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { createColumnHelper, flexRender, getCoreRowModel, useReactTable } from "@tanstack/react-table";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/admin/ui/table";
import { formatCount, formatDate, formatPrice } from "@/lib/format";
import { customerHref, type AdminCustomerListItem } from "../schemas";
import { AccountStatusBadge, TypeBadge } from "./CustomerBadges";

const column = createColumnHelper<AdminCustomerListItem>();

function Phone({ phone }: { phone: string | null | undefined }) {
  if (!phone) return <span className="text-soft-foreground">—</span>;
  return (
    <bdi dir="ltr" className="tabular-nums">
      {phone}
    </bdi>
  );
}

function Total({ value }: { value: string }) {
  return (
    <span dir="ltr" className="font-latin font-semibold tabular-nums">
      {formatPrice(value)}
    </span>
  );
}

/**
 * The customers list (SRS §6.7): name and email, phone, type, orders count, confirmed purchases,
 * sign-up date and status. A table from `lg`, cards below. Both read the same TanStack Table rows.
 */
export function CustomersTable({ customers }: { customers: AdminCustomerListItem[] }) {
  "use no memo";
  const t = useTranslations("Customers");
  const router = useRouter();

  const columns = [
    column.accessor("name", {
      header: t("column.name"),
      cell: (c) => (
        <span className="block min-w-0">
          <span className="block truncate font-semibold">{c.getValue()}</span>
          <bdi dir="ltr" className="block truncate text-sm text-soft-foreground">
            {c.row.original.email}
          </bdi>
        </span>
      ),
    }),
    column.accessor("phone", { header: t("column.phone"), cell: (c) => <Phone phone={c.getValue()} /> }),
    column.display({ id: "type", header: t("column.type"), cell: (c) => <TypeBadge customer={c.row.original} /> }),
    column.accessor("orders_count", {
      header: t("column.orders"),
      cell: (c) => <span className="tabular-nums">{formatCount(c.getValue())}</span>,
    }),
    column.accessor("confirmed_total", { header: t("column.total"), cell: (c) => <Total value={c.getValue()} /> }),
    column.accessor("created_at", { header: t("column.created"), cell: (c) => formatDate(c.getValue()) }),
    column.accessor("status", { header: t("column.status"), cell: (c) => <AccountStatusBadge status={c.getValue()} /> }),
  ];

  // eslint-disable-next-line react-hooks/incompatible-library -- known and handled by "use no memo" above.
  const table = useReactTable({ data: customers, columns, getCoreRowModel: getCoreRowModel(), getRowId: (row) => String(row.id) });

  return (
    <>
      <div className="hidden overflow-hidden rounded-xl ring-1 ring-foreground/10 lg:block">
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
              <TableRow key={row.id} className="cursor-pointer" onClick={() => router.push(customerHref(row.original.id))}>
                {row.getVisibleCells().map((cell, index) => (
                  <TableCell key={cell.id} className="h-16 px-4">
                    {index === 0 ? (
                      // The name is a real link: keyboard, middle click and "open in new tab" work.
                      <Link
                        href={customerHref(row.original.id)}
                        onClick={(event) => event.stopPropagation()}
                        className="block max-w-64 hover:underline"
                      >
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

      <ul className="grid gap-3 lg:hidden">
        {table.getRowModel().rows.map(({ original: customer }) => (
          <li key={customer.id}>
            <Link
              href={customerHref(customer.id)}
              className="block rounded-xl p-4 ring-1 ring-foreground/10 transition-colors duration-300 hover:bg-muted/40"
            >
              <div className="flex items-start justify-between gap-3">
                <span className="min-w-0">
                  <span className="block truncate font-semibold">{customer.name}</span>
                  <bdi dir="ltr" className="block truncate text-sm text-soft-foreground">
                    {customer.email}
                  </bdi>
                </span>
                <AccountStatusBadge status={customer.status} />
              </div>
              <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1.5 border-t pt-3 text-sm">
                <dt className="text-soft-foreground">{t("column.type")}</dt>
                <dd>
                  <TypeBadge customer={customer} />
                </dd>
                <dt className="text-soft-foreground">{t("column.phone")}</dt>
                <dd>
                  <Phone phone={customer.phone} />
                </dd>
                <dt className="text-soft-foreground">{t("column.orders")}</dt>
                <dd className="tabular-nums">{formatCount(customer.orders_count)}</dd>
                <dt className="text-soft-foreground">{t("column.total")}</dt>
                <dd>
                  <Total value={customer.confirmed_total} />
                </dd>
                <dt className="text-soft-foreground">{t("column.created")}</dt>
                <dd>{formatDate(customer.created_at)}</dd>
              </dl>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
