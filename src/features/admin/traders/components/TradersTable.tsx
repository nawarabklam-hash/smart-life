"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { createColumnHelper, flexRender, getCoreRowModel, useReactTable } from "@tanstack/react-table";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/admin/ui/table";
import { formatDate } from "@/lib/format";
import { traderHref, type AdminTraderListItem, type TraderStatus } from "../schemas";

const column = createColumnHelper<AdminTraderListItem>();

function Phone({ phone }: { phone: string | null | undefined }) {
  if (!phone) return <span className="text-soft-foreground">—</span>;
  return (
    <bdi dir="ltr" className="tabular-nums">
      {phone}
    </bdi>
  );
}

const dateOrDash = (value: string | null | undefined) => (value ? formatDate(value) : "—");

/**
 * One tab of the traders list (SRS §6.8): trader and email, shop, governorate, phone, how they
 * became a trader, and the request date (pending) or the decision date (the other tabs).
 * A table from `lg`, cards below. Both read the same TanStack Table rows.
 */
export function TradersTable({ traders, status }: { traders: AdminTraderListItem[]; status: TraderStatus }) {
  "use no memo";
  const t = useTranslations("Traders");
  const router = useRouter();
  const dateKey = status === "pending" ? "submitted_at" : "decided_at";
  const dateLabel = status === "pending" ? t("column.submitted") : t("column.decided");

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
    column.accessor("shop_name", { header: t("column.shop") }),
    column.accessor("governorate_name", { header: t("column.governorate") }),
    column.accessor("phone", { header: t("column.phone"), cell: (c) => <Phone phone={c.getValue()} /> }),
    column.accessor("source", { header: t("column.source"), cell: (c) => t(`source.${c.getValue()}`) }),
    column.accessor(dateKey, { header: dateLabel, cell: (c) => dateOrDash(c.getValue()) }),
  ];

  // eslint-disable-next-line react-hooks/incompatible-library -- known and handled by "use no memo" above.
  const table = useReactTable({ data: traders, columns, getCoreRowModel: getCoreRowModel(), getRowId: (row) => String(row.id) });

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
              <TableRow key={row.id} className="cursor-pointer" onClick={() => router.push(traderHref(row.original.id))}>
                {row.getVisibleCells().map((cell, index) => (
                  <TableCell key={cell.id} className="h-16 px-4">
                    {index === 0 ? (
                      // The name is a real link: keyboard, middle click and "open in new tab" work.
                      <Link
                        href={traderHref(row.original.id)}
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
        {table.getRowModel().rows.map(({ original: trader }) => (
          <li key={trader.id}>
            <Link
              href={traderHref(trader.id)}
              className="block rounded-xl p-4 ring-1 ring-foreground/10 transition-colors duration-300 hover:bg-muted/40"
            >
              <p className="truncate font-semibold">{trader.shop_name}</p>
              <p className="truncate text-sm text-soft-foreground">{trader.name}</p>
              <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1.5 border-t pt-3 text-sm">
                <dt className="text-soft-foreground">{t("column.governorate")}</dt>
                <dd>{trader.governorate_name}</dd>
                <dt className="text-soft-foreground">{t("column.phone")}</dt>
                <dd>
                  <Phone phone={trader.phone} />
                </dd>
                <dt className="text-soft-foreground">{t("column.source")}</dt>
                <dd>{t(`source.${trader.source}`)}</dd>
                <dt className="text-soft-foreground">{dateLabel}</dt>
                <dd>{dateOrDash(trader[dateKey])}</dd>
              </dl>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
