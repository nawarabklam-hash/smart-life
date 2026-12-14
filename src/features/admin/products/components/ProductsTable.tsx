"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { createColumnHelper, flexRender, getCoreRowModel, useReactTable } from "@tanstack/react-table";
import { Thumb } from "@/components/admin/Thumb";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/admin/ui/table";
import type { AdminProductListItem } from "../schemas";
import { ProductRowMenu, PublishStatus, Stock } from "./ProductRowParts";
import { QuickPrice } from "./QuickPrice";

const column = createColumnHelper<AdminProductListItem>();
const productHref = (id: number) => `/admin/products/${id}`;

/** Name, then "brand · model" under it (13px, grey). */
function Name({ product }: { product: AdminProductListItem }) {
  return (
    <span className="min-w-0">
      <span className="block text-[0.9375rem] font-semibold">{product.name_ar}</span>
      {product.brand || product.model_number ? (
        <span className="block truncate text-[0.8125rem] text-soft-foreground">
          {product.brand?.name_ar}
          {product.brand && product.model_number ? " · " : null}
          {product.model_number ? <bdi dir="ltr">{product.model_number}</bdi> : null}
        </span>
      ) : null}
    </span>
  );
}

/**
 * The products list (SRS §6.5): picture, name with brand and model, the first option's price (or the
 * quick price fields), the show / hide switch with what is missing, availability, and a "•••" menu
 * (edit, available / not). A table from
 * `md` (TanStack Table, TD §8.3), cards below. Clicks inside the menu or the badge never open the product.
 */
export function ProductsTable({ products, canPrices }: { products: AdminProductListItem[]; canPrices: boolean }) {
  "use no memo";
  const t = useTranslations("Products");
  const router = useRouter();

  const columns = [
    column.display({
      id: "product",
      header: t("column.product"),
      cell: (c) => (
        <Link
          href={productHref(c.row.original.id)}
          onClick={(event) => event.stopPropagation()}
          className="flex items-center gap-3 hover:[&_span:first-child]:underline"
        >
          <Thumb src={c.row.original.image?.sm} className="size-11 rounded-[10px]" />
          <Name product={c.row.original} />
        </Link>
      ),
    }),
    column.display({ id: "price", header: t("column.price"), cell: (c) => <QuickPrice product={c.row.original} canPrices={canPrices} /> }),
    column.display({ id: "status", header: t("column.status"), cell: (c) => <PublishStatus product={c.row.original} /> }),
    column.display({ id: "stock", header: t("column.stock"), cell: (c) => <Stock product={c.row.original} /> }),
    column.display({
      id: "menu",
      header: () => <span className="sr-only">{t("column.actions")}</span>,
      cell: (c) => <ProductRowMenu product={c.row.original} href={productHref(c.row.original.id)} />,
    }),
  ];

  // eslint-disable-next-line react-hooks/incompatible-library -- known and handled by "use no memo" above.
  const table = useReactTable({ data: products, columns, getCoreRowModel: getCoreRowModel(), getRowId: (row) => String(row.id) });

  return (
    <>
      <div className="hidden overflow-hidden rounded-xl ring-1 ring-foreground/10 md:block">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((group) => (
              <TableRow key={group.id} className="bg-muted/50 hover:bg-muted/50">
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
              <TableRow key={row.id} className="cursor-pointer hover:bg-row-hover" onClick={() => router.push(productHref(row.original.id))}>
                {row.getVisibleCells().map((cell) => (
                  <TableCell key={cell.id} className={cell.column.id === "menu" ? "w-12 px-2 py-2.5" : "px-4 py-2.5 whitespace-normal"}>
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <ul className="divide-y overflow-hidden rounded-xl ring-1 ring-foreground/10 md:hidden">
        {table.getRowModel().rows.map(({ original: product }) => (
          <li key={product.id} className="p-3">
            <div className="flex items-start gap-3">
              <Link href={productHref(product.id)} className="flex min-w-0 flex-1 items-center gap-3">
                <Thumb src={product.image?.sm} className="size-11 rounded-[10px]" />
                <Name product={product} />
              </Link>
              <ProductRowMenu product={product} href={productHref(product.id)} />
            </div>
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-2 ps-14">
              <QuickPrice product={product} canPrices={canPrices} />
              <Stock product={product} />
            </div>
            <div className="mt-2.5 ps-14">
              <PublishStatus product={product} />
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
