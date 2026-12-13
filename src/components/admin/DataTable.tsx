"use client";

import { flexRender, type Table as TanStackTable } from "@tanstack/react-table";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/admin/ui/table";
import { cn } from "@/lib/utils";

/**
 * The admin list table (owner's design, TD §8.3): a white card, a light header row, rows that tint on
 * hover. It only draws a TanStack table the list builds; paging and filters stay the server's.
 * `onRowClick`: the whole row opens the item (links inside keep their own click). `pending`: fades
 * the rows while a new filter loads.
 */
export function DataTable<T>({
  table,
  onRowClick,
  cellClassName,
  pending = false,
}: {
  table: TanStackTable<T>;
  onRowClick?: (row: T) => void;
  /** Per column id, extra classes for its cells (e.g. a narrow menu column). */
  cellClassName?: Partial<Record<string, string>>;
  pending?: boolean;
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-line bg-card">
      <Table>
        <TableHeader>
          {table.getHeaderGroups().map((group) => (
            <TableRow key={group.id} className="border-line bg-table-head hover:bg-table-head">
              {group.headers.map((header) => (
                <TableHead key={header.id} className="h-11 px-4 text-start text-[0.8125rem] font-semibold text-soft-foreground">
                  {header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}
                </TableHead>
              ))}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody className={cn("transition-opacity duration-200", pending && "opacity-60")}>
          {table.getRowModel().rows.map((row) => (
            <TableRow
              key={row.id}
              onClick={
                onRowClick
                  ? (event) => {
                      if ((event.target as HTMLElement).closest("a, button, [role=switch], input, label")) return;
                      onRowClick(row.original);
                    }
                  : undefined
              }
              className={cn("border-line transition-colors duration-150 hover:bg-row-hover", onRowClick && "cursor-pointer")}
            >
              {row.getVisibleCells().map((cell) => (
                <TableCell key={cell.id} className={cn("px-4 py-3 whitespace-normal", cellClassName?.[cell.column.id])}>
                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

/** Rows that pulse while a list loads (owner's design), instead of "loading…". */
export function TableSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div className="overflow-hidden rounded-xl border border-line bg-card" aria-hidden>
      <div className="h-11 bg-table-head" />
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="flex items-center gap-4 border-t border-line px-4 py-3">
          <span className="size-10 shrink-0 animate-pulse rounded-full bg-muted motion-reduce:animate-none" />
          <span className="h-3 flex-1 animate-pulse rounded bg-muted motion-reduce:animate-none" />
          <span className="h-3 w-24 animate-pulse rounded bg-muted motion-reduce:animate-none" />
        </div>
      ))}
    </div>
  );
}
