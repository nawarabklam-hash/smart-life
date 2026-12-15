"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { createColumnHelper, flexRender, getCoreRowModel, useReactTable } from "@tanstack/react-table";
import { InitialAvatar } from "@/components/admin/InitialAvatar";
import { TraderRowActions } from "@/components/admin/TraderRowActions";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/admin/ui/table";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { CountCell, MoneyCell } from "@/components/admin/ListCells";
import { SortHeader, ariaSort } from "@/components/admin/SortHeader";
import { DEFAULT_CUSTOMER_SORT, customerHref, customersHref, type AdminCustomerListItem, type CustomersQuery } from "../schemas";
import { AccountStatusBadge, TypeBadge } from "./CustomerBadges";

const column = createColumnHelper<AdminCustomerListItem>();

/** Which sort key each sortable column uses. */
const sortColumn: Record<string, string> = { orders_count: "orders", confirmed_total: "total", created_at: "created" };

/** Approve / reject a pending trader in place (the "⋯" menu of approved traders lives on the traders page). */
function TraderDecisionCell({ customer, className }: { customer: AdminCustomerListItem; className?: string }) {
  if (customer.type !== "trader" || customer.trader_status !== "pending") return null;
  return <TraderRowActions id={customer.id} name={customer.name} status={customer.trader_status} className={className} />;
}

/**
 * The name with its initial, and the phone under it (the email is in the tooltip and the customer page).
 * A blocked account gets its red badge beside the name; an active one shows nothing (owner's choice).
 */
function NameCell({ customer }: { customer: AdminCustomerListItem }) {
  return (
    <span className="flex min-w-0 items-center gap-3" title={customer.email}>
      <InitialAvatar name={customer.name} className="size-7.5 text-[0.8125rem]" />
      <span className="grid min-w-0 justify-items-start">
        <span className="flex max-w-full min-w-0 items-center gap-2">
          <span className="max-w-64 truncate text-[0.9375rem] font-semibold">{customer.name}</span>
          <AccountStatusBadge status={customer.status} quietActive />
        </span>
        {customer.phone ? (
          <bdi dir="ltr" className="text-[0.8125rem] text-soft-foreground tabular-nums">
            {customer.phone}
          </bdi>
        ) : null}
      </span>
    </span>
  );
}

/**
 * The customers list (SRS §6.7), owner's design: name with initial and phone, type, orders count,
 * confirmed purchases and sign-up date; "blocked" beside the name, no status column. A table from `lg`,
 * cards below; both read the same TanStack Table rows. The whole row opens the customer.
 */
export function CustomersTable({
  customers,
  query,
  canTraders = false,
}: {
  customers: AdminCustomerListItem[];
  query: CustomersQuery;
  canTraders?: boolean;
}) {
  "use no memo";
  const t = useTranslations("Customers");
  const tRow = useTranslations("TraderRow");
  const router = useRouter();

  const columns = [
    column.accessor("name", { header: t("column.name"), cell: (c) => <NameCell customer={c.row.original} /> }),
    column.display({ id: "type", header: t("column.type"), cell: (c) => <TypeBadge customer={c.row.original} /> }),
    column.accessor("orders_count", { header: () => <SortHeader label={t("column.orders")} sortKey="orders" sort={query.sort ?? DEFAULT_CUSTOMER_SORT} href={(sort) => customersHref({ ...query, sort, page: 1 })} />, cell: (c) => <CountCell count={c.getValue()} /> }),
    column.accessor("confirmed_total", { header: () => <SortHeader label={t("column.total")} sortKey="total" sort={query.sort ?? DEFAULT_CUSTOMER_SORT} href={(sort) => customersHref({ ...query, sort, page: 1 })} />, cell: (c) => <MoneyCell value={c.getValue()} /> }),
    column.accessor("created_at", {
      header: () => <SortHeader label={t("column.created")} sortKey="created" sort={query.sort ?? DEFAULT_CUSTOMER_SORT} href={(sort) => customersHref({ ...query, sort, page: 1 })} />,
      cell: (c) => <span className="text-sm tabular-nums">{formatDate(c.getValue())}</span>,
    }),
    // Approve / reject a pending trader in place (owner's design): only for an admin with traders.manage.
    ...(canTraders
      ? [
          column.display({
            id: "decide",
            header: () => <span className="sr-only">{tRow("column")}</span>,
            cell: (c) => <TraderDecisionCell customer={c.row.original} className="justify-end" />,
          }),
        ]
      : []),
  ];

  // eslint-disable-next-line react-hooks/incompatible-library -- known and handled by "use no memo" above.
  const table = useReactTable({ data: customers, columns, getCoreRowModel: getCoreRowModel(), getRowId: (row) => String(row.id) });

  return (
    <>
      <div className="hidden overflow-hidden rounded-xl border border-line bg-card lg:block">
        <Table>
          <TableHeader className="bg-table-head">
            {table.getHeaderGroups().map((group) => (
              <TableRow key={group.id} className="border-line hover:bg-transparent">
                {group.headers.map((header) => (
                  <TableHead
                    key={header.id}
                    aria-sort={ariaSort(sortColumn[header.column.id], query.sort ?? DEFAULT_CUSTOMER_SORT)}
                    className="h-11 px-4 text-start text-[0.8125rem] font-semibold text-soft-foreground"
                  >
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
                className="cursor-pointer border-line transition-colors duration-150 hover:bg-row-hover"
                onClick={(event) => {
                  if ((event.target as HTMLElement).closest("a")) return;
                  router.push(customerHref(row.original.id));
                }}
              >
                {row.getVisibleCells().map((cell, index) => (
                  <TableCell key={cell.id} className="px-4 py-3">
                    {index === 0 ? (
                      // The name is a real link: keyboard, middle click and "open in new tab" work.
                      <Link href={customerHref(row.original.id)} className="block hover:[&_.font-semibold]:underline">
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

      <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-card lg:hidden">
        {table.getRowModel().rows.map(({ original: customer }) => (
          <li key={customer.id}>
            <Link href={customerHref(customer.id)} className="block p-4 transition-colors duration-150 hover:bg-row-hover">
              <div className="flex items-start justify-between gap-3">
                <NameCell customer={customer} />
                <TypeBadge customer={customer} />
              </div>
              <dl className="mt-3 grid grid-cols-3 gap-2 text-sm">
                <div>
                  <dt className="text-[0.8125rem] text-soft-foreground">{t("column.orders")}</dt>
                  <dd className={cn("font-medium")}>
                    <CountCell count={customer.orders_count} />
                  </dd>
                </div>
                <div>
                  <dt className="text-[0.8125rem] text-soft-foreground">{t("column.total")}</dt>
                  <dd>
                    <MoneyCell value={customer.confirmed_total} />
                  </dd>
                </div>
                <div>
                  <dt className="text-[0.8125rem] text-soft-foreground">{t("column.created")}</dt>
                  <dd className="tabular-nums">{formatDate(customer.created_at)}</dd>
                </div>
              </dl>
            </Link>
            {/* Outside the link: a button cannot sit inside a link. */}
            {canTraders ? <TraderDecisionCell customer={customer} className="-mt-1 justify-end px-4 pb-4" /> : null}
          </li>
        ))}
      </ul>
    </>
  );
}
