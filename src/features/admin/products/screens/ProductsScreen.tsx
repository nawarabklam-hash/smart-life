import Link from "next/link";
import { Package, Plus } from "lucide-react";
import { ListPagination } from "@/components/admin/ListPagination";
import { buttonVariants } from "@/components/admin/ui/button";
import { adminT } from "@/features/admin/i18n";
import { cn } from "@/lib/utils";
import { ProductsFilters } from "../components/ProductsFilters";
import { ProductsTable } from "../components/ProductsTable";
import { ProductTabs } from "../components/ProductTabs";
import { productAccess } from "../load";
import { isFiltered, parseProductsQuery, productsHref } from "../schemas";
import { listCatalogRefs, listProducts } from "../services";

type SearchParams = Record<string, string | string[] | undefined>;

/** /admin/products (SRS §6.5): the products, with tabs, search, filter chips and pages. */
export async function ProductsScreen({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const t = adminT("Products");
  const { token } = await productAccess();
  const query = parseProductsQuery(await searchParams);
  const [products, refs] = await Promise.all([listProducts(token, query), listCatalogRefs(token)]);

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-baseline gap-3">
          <h1 className="text-2xl/8 font-semibold">{t("title")}</h1>
          <p className="text-sm text-soft-foreground">{t("count", { count: products.meta.total })}</p>
        </div>
        <Link href="/admin/products/new" className={cn(buttonVariants(), "h-10 gap-1.5 rounded-lg px-4")}>
          <Plus className="size-4.5" aria-hidden />
          {t("new")}
        </Link>
      </header>

      <ProductTabs query={query} counts={products.meta.counts} />

      <ProductsFilters
        key={JSON.stringify({ ...query, page: undefined })}
        query={query}
        categories={refs.categories}
        brands={refs.brands}
      />

      {products.data.length === 0 ? (
        <div className="flex flex-col items-center rounded-xl bg-muted/60 px-4 py-12 text-center">
          <Package className="size-8 text-muted-foreground" aria-hidden />
          <p className="mt-3 text-soft-foreground">{isFiltered(query) ? t("emptyFiltered") : t("empty")}</p>
        </div>
      ) : (
        <ProductsTable products={products.data} />
      )}

      <ListPagination meta={products.meta} href={(page) => productsHref({ ...query, page })} />
    </div>
  );
}
