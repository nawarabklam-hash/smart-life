"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { createColumnHelper, flexRender, getCoreRowModel, useReactTable } from "@tanstack/react-table";
import { InitialAvatar } from "@/components/admin/InitialAvatar";
import { TraderRowActions } from "@/components/admin/TraderRowActions";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/admin/ui/table";
import { formatDate } from "@/lib/format";
import { traderHref, type AdminTraderListItem, type TraderStatus } from "../schemas";

const column = createColumnHelper<AdminTraderListItem>();

/** A missing value shows as a quiet dash (same as the customers list). */
function None() {
  return <span className="text-empty-value">—</span>;
}

/** The person with their initial and the phone under it; the email is in the tooltip (owner's design). */
function NameCell({ trader }: { trader: AdminTraderListItem }) {
  return (
    <span className="flex min-w-0 items-center gap-3" title={trader.email}>
      <InitialAvatar name={trader.name} className="size-7.5 text-[0.8125rem]" />
      <span className="grid min-w-0 justify-items-start">
        <span className="max-w-56 truncate text-[0.9375rem] font-semibold">{trader.name}</span>
        {trader.phone ? (
          <bdi dir="ltr" className="text-[0.8125rem] text-soft-foreground tabular-nums">
            {trader.phone}
          </bdi>
        ) : null}
      </span>
    </span>
  );
}

/** How they became a trader, as a small grey chip. */
function Source({ trader }: { trader: AdminTraderListItem }) {
  const t = useTranslations("Traders");
  return (
    <span className="inline-flex shrink-0 items-center rounded-full bg-tab-count px-2.5 py-[3px] text-xs/[1.4] font-semibold whitespace-nowrap text-chip-ink">
      {t(`source.${trader.source}`)}
    </span>
  );
}

function DateCell({ value }: { value: string | null | undefined }) {
  return value ? <span className="text-sm tabular-nums">{formatDate(value)}</span> : <None />;
}

/**
 * One tab of the traders list (SRS §6.8), owner's design like the customers list: the person (initial,
 * name, phone; email in the tooltip), the shop, the governorate, how they became a trader, and the
 * request date (pending) or the decision date. Pending rows get approve / reject, approved rows a "⋯"
 * menu with suspend. The whole row opens the trader. A table from `lg`, cards below.
 */
export function TradersTable({ traders, status }: { traders: AdminTraderListItem[]; status: TraderStatus }) {
  "use no memo";
  const t = useTranslations("Traders");
  const tRow = useTranslations("TraderRow");
  const router = useRouter();
  const dateKey = status === "pending" ? "submitted_at" : "decided_at";
  const dateLabel = status === "pending" ? t("column.submitted") : t("column.decided");
  const withActions = status === "pending" || status === "approved";

  const columns = [
    column.accessor("name", { header: t("column.name"), cell: (c) => <NameCell trader={c.row.original} /> }),
    column.accessor("shop_name", { header: t("column.shop"), cell: (c) => <span className="font-medium">{c.getValue()}</span> }),
    column.accessor("governorate_name", { header: t("column.governorate") }),
    column.accessor("source", { header: t("column.source"), cell: (c) => <Source trader={c.row.original} /> }),
    column.accessor(dateKey, { header: dateLabel, cell: (c) => <DateCell value={c.getValue()} /> }),
    ...(withActions
      ? [
          column.display({
            id: "actions",
            header: () => <span className="sr-only">{tRow("column")}</span>,
            cell: (c) => (
              <TraderRowActions id={c.row.original.id} name={c.row.original.name} status={c.row.original.status} className="justify-end" />
            ),
          }),
        ]
      : []),
  ];

  // eslint-disable-next-line react-hooks/incompatible-library -- known and handled by "use no memo" above.
  const table = useReactTable({ data: traders, columns, getCoreRowModel: getCoreRowModel(), getRowId: (row) => String(row.id) });

  return (
    <>
      <div className="hidden overflow-hidden rounded-xl border border-line bg-card lg:block">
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
            {table.getRowModel().rows.map((row) => (
              <TableRow
                key={row.id}
                className="cursor-pointer border-line transition-colors duration-150 hover:bg-row-hover"
                onClick={(event) => {
                  if ((event.target as HTMLElement).closest("a")) return;
                  router.push(traderHref(row.original.id));
                }}
              >
                {row.getVisibleCells().map((cell, index) => (
                  <TableCell key={cell.id} className="px-4 py-3">
                    {index === 0 ? (
                      // The name is a real link: keyboard, middle click and "open in new tab" work.
                      <Link href={traderHref(row.original.id)} className="block hover:[&_.font-semibold]:underline">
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
        {table.getRowModel().rows.map(({ original: trader }) => (
          <li key={trader.id}>
            <Link href={traderHref(trader.id)} className="block p-4 transition-colors duration-150 hover:bg-row-hover">
              <div className="flex items-start justify-between gap-3">
                <NameCell trader={trader} />
                <Source trader={trader} />
              </div>
              <dl className="mt-3 grid grid-cols-3 gap-2 text-sm">
                <div>
                  <dt className="text-[0.8125rem] text-soft-foreground">{t("column.shop")}</dt>
                  <dd className="truncate font-medium">{trader.shop_name}</dd>
                </div>
                <div>
                  <dt className="text-[0.8125rem] text-soft-foreground">{t("column.governorate")}</dt>
                  <dd className="truncate">{trader.governorate_name}</dd>
                </div>
                <div>
                  <dt className="text-[0.8125rem] text-soft-foreground">{dateLabel}</dt>
                  <dd>
                    <DateCell value={trader[dateKey]} />
                  </dd>
                </div>
              </dl>
            </Link>
            {/* Outside the link: a button cannot sit inside a link. */}
            {withActions ? <TraderRowActions id={trader.id} name={trader.name} status={trader.status} className="-mt-1 justify-end px-4 pb-4" /> : null}
          </li>
        ))}
      </ul>
    </>
  );
}
