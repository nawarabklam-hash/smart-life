"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { createColumnHelper, flexRender, getCoreRowModel, useReactTable } from "@tanstack/react-table";
import { Plus } from "lucide-react";
import { Thumb } from "@/components/admin/Thumb";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/admin/ui/table";
import { formatPrice } from "@/lib/format";
import type { AdminProductListItem } from "../schemas";
import { ProductRowMenu, PublishBadge, Stock } from "./ProductRowParts";

const column = createColumnHelper<AdminProductListItem>();
const productHref = (id: number) => `/admin/products/${id}`;

/** Name, then "category · brand" under it. */
function Name({ product }: { product: AdminProductListItem }) {
  return (
    <span className="min-w-0">
      <span className="block font-semibold">{product.name_ar}</span>
      <span className="block truncate text-sm text-soft-foreground">
        {[product.category.name_ar, product.brand?.name_ar].filter(Boolean).join(" · ")}
      </span>
    </span>
  );
}

/** The first option's retail price, or a link straight to the product's prices when it has none. */
function Price({ product }: { product: AdminProductListItem }) {
  const t = useTranslations("Products");
  if (!product.display_retail_price) {
    return (
      <Link
        href={`${productHref(product.id)}#variants`}
        onClick={(event) => event.stopPropagation()}
        className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
      >
        <Plus className="size-4" aria-hidden />
        {t("addPrice")}
      </Link>
    );
  }
  return (
    <span dir="ltr" className="font-latin font-semibold tabular-nums">
      {formatPrice(product.display_retail_price)}
    </span>
  );
}

/**
 * The products list (SRS §6.5): picture, name with category and brand, the first option's price
 * (or "add a price"), where it stands in the store (published, hidden, or not ready with the missing
 * conditions), availability, and a "•••" menu (edit, show / hide, available / not). A table from
 * `md` (TanStack Table, TD §8.3), cards below. Clicks inside the menu or the badge never open the product.
 */
export function ProductsTable({ products }: { products: AdminProductListItem[] }) {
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
          <Thumb src={c.row.original.image?.sm} className="size-11" />
          <Name product={c.row.original} />
        </Link>
      ),
    }),
    column.display({ id: "price", header: t("column.price"), cell: (c) => <Price product={c.row.original} /> }),
    column.display({ id: "status", header: t("column.status"), cell: (c) => <PublishBadge product={c.row.original} /> }),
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
              <TableRow key={row.id} className="cursor-pointer" onClick={() => router.push(productHref(row.original.id))}>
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
                <Thumb src={product.image?.sm} className="size-12" />
                <Name product={product} />
              </Link>
              <ProductRowMenu product={product} href={productHref(product.id)} />
            </div>
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-2 ps-15">
              <Price product={product} />
              <span className="flex items-center gap-3">
                <PublishBadge product={product} />
                <Stock product={product} />
              </span>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
