"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { createColumnHelper, flexRender, getCoreRowModel, useReactTable } from "@tanstack/react-table";
import { TriangleAlert } from "lucide-react";
import { Thumb } from "@/components/admin/Thumb";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/admin/ui/table";
import { formatPrice } from "@/lib/format";
import type { AdminProductListItem } from "../schemas";
import { AvailabilitySwitch, VisibilitySwitch } from "./ProductSwitches";

const column = createColumnHelper<AdminProductListItem>();
const productHref = (id: number) => `/admin/products/${id}`;

function Name({ product }: { product: AdminProductListItem }) {
  return (
    <span className="min-w-0">
      <span className="block font-medium">{product.name_ar}</span>
      {product.model_number ? (
        <span className="block text-sm text-soft-foreground">
          <bdi dir="ltr">{product.model_number}</bdi>
        </span>
      ) : null}
    </span>
  );
}

function Price({ price }: { price: AdminProductListItem["display_retail_price"] }) {
  const t = useTranslations("Products");
  if (!price) return <span className="text-sm text-soft-foreground">{t("noPrice")}</span>;
  return (
    <span dir="ltr" className="font-latin font-semibold tabular-nums">
      {formatPrice(price)}
    </span>
  );
}

/** The visibility switch, with a warning when it is on but the product misses a publish condition. */
function Visibility({ product }: { product: AdminProductListItem }) {
  const t = useTranslations("Products");
  return (
    <span className="inline-grid gap-1">
      <VisibilitySwitch id={product.id} name={product.name_ar} visible={product.is_visible} />
      {product.missing_requirements.length ? (
        <span className="inline-flex items-center gap-1 text-xs font-medium text-warning">
          <TriangleAlert className="size-3.5 shrink-0" aria-hidden />
          {t("filter.incomplete")}
        </span>
      ) : null}
    </span>
  );
}

/** One active variant: a switch. Several: the product's state, changed per variant in its page. */
function Availability({ product }: { product: AdminProductListItem }) {
  const t = useTranslations("Products");
  if (product.single_variant_id) {
    return <AvailabilitySwitch variantId={product.single_variant_id} name={product.name_ar} available={product.is_available} />;
  }
  return (
    <span className="grid text-sm">
      <span className={product.is_available ? "font-medium" : "text-soft-foreground"}>
        {product.is_available ? t("availability.available") : t("availability.unavailable")}
      </span>
      <span className="text-xs text-soft-foreground">{t("availability.manyVariants")}</span>
    </span>
  );
}

/**
 * The products list (SRS §6.5): picture, name, category, brand, first option's price, visibility and
 * availability, both switched from the list. A table from `md`, cards below; both read the same
 * TanStack Table rows (TD §8.3). Clicks on a switch never open the product.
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
        <span className="flex items-center gap-3">
          <Thumb src={c.row.original.image?.sm} className="size-12" />
          <Name product={c.row.original} />
        </span>
      ),
    }),
    column.display({ id: "category", header: t("column.category"), cell: (c) => c.row.original.category.name_ar }),
    column.display({ id: "brand", header: t("column.brand"), cell: (c) => c.row.original.brand?.name_ar ?? t("noBrand") }),
    column.display({ id: "price", header: t("column.price"), cell: (c) => <Price price={c.row.original.display_retail_price} /> }),
    column.display({ id: "visibility", header: t("column.visibility"), cell: (c) => <Visibility product={c.row.original} /> }),
    column.display({ id: "availability", header: t("column.availability"), cell: (c) => <Availability product={c.row.original} /> }),
  ];
  const interactive = new Set(["visibility", "availability"]);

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
                  <TableHead key={header.id} className="h-11 px-4 text-start text-soft-foreground">
                    {flexRender(header.column.columnDef.header, header.getContext())}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows.map((row) => (
              <TableRow key={row.id} className="cursor-pointer" onClick={() => router.push(productHref(row.original.id))}>
                {row.getVisibleCells().map((cell, index) => (
                  <TableCell
                    key={cell.id}
                    className="px-4 py-2.5 whitespace-normal"
                    onClick={interactive.has(cell.column.id) ? (event) => event.stopPropagation() : undefined}
                  >
                    {index === 0 ? (
                      // The name is a real link: keyboard, middle click and "open in new tab" work.
                      <Link href={productHref(row.original.id)} onClick={(event) => event.stopPropagation()} className="hover:underline">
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
        {table.getRowModel().rows.map(({ original: product }) => (
          <li key={product.id} className="rounded-xl ring-1 ring-foreground/10">
            <Link href={productHref(product.id)} className="flex items-center gap-3 rounded-t-xl p-3 hover:bg-muted/40">
              <Thumb src={product.image?.sm} />
              <span className="min-w-0 flex-1">
                <Name product={product} />
                <span className="mt-0.5 block truncate text-sm text-soft-foreground">
                  {[product.category.name_ar, product.brand?.name_ar].filter(Boolean).join(" · ")}
                </span>
              </span>
              <Price price={product.display_retail_price} />
            </Link>
            <div className="flex flex-wrap items-start justify-between gap-3 border-t px-3 py-2.5">
              <Visibility product={product} />
              <Availability product={product} />
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
