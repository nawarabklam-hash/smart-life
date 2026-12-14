import Link from "next/link";
import { Package, Plus } from "lucide-react";
import { EmptyState } from "@/components/admin/EmptyState";
import { ListPagination } from "@/components/admin/ListPagination";
import { PageHeader } from "@/components/admin/PageHeader";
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
  const { token, canPrices } = await productAccess();
  const query = parseProductsQuery(await searchParams);
  const [products, refs] = await Promise.all([listProducts(token, query), listCatalogRefs(token)]);

  return (
    <div data-page="themed" className="animate-page-in space-y-5">
      <PageHeader
        icon={Package}
        tone="violet"
        title={t("title")}
        description={t("intro")}
        meta={<span className="text-sm text-soft-foreground tabular-nums">{t("count", { count: products.meta.total })}</span>}
        actions={
          <Link href="/admin/products/new" className={cn(buttonVariants(), "h-10 gap-1.5 rounded-lg px-4")}>
            <Plus className="size-4.5" aria-hidden />
            {t("new")}
          </Link>
        }
      />

      <ProductTabs query={query} counts={products.meta.counts} />

      <ProductsFilters
        key={JSON.stringify({ ...query, page: undefined })}
        query={query}
        categories={refs.categories}
        brands={refs.brands}
      />

      {products.data.length === 0 ? (
        <EmptyState icon={Package} tone="violet" title={isFiltered(query) ? t("emptyFiltered") : t("empty")} />
      ) : (
        <ProductsTable products={products.data} canPrices={canPrices} />
      )}

      <ListPagination meta={products.meta} href={(page) => productsHref({ ...query, page })} />
    </div>
  );
}
