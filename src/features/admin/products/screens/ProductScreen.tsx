import { Package } from "lucide-react";
import { BackLink } from "@/components/admin/BackLink";
import { FreshOnVisit } from "@/components/admin/FreshOnVisit";
import { SectionHeader } from "@/components/admin/SectionHeader";
import { adminT } from "@/features/admin/i18n";
import { ProductMoreMenu } from "../components/DeleteProduct";
import { DuplicateProduct } from "../components/DuplicateProduct";
import { ProductEditor } from "../components/ProductEditor";
import { StoreStateBadge } from "../components/ProductRowParts";
import { productAccess, productId } from "../load";
import { getProduct, listCatalogRefs, listOptionTypeRefs } from "../services";

/**
 * /admin/products/{id} (SRS §6.5), owner's design: the name with where it stands in the store,
 * "copy" and a "•••" menu (delete: owner only, a product no order has), then the editor: info and
 * prices on the main side, readiness and settings on the side, one save bar. Pictures come next.
 */
export async function ProductScreen({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const t = adminT("Products");
  const { data, canPrices, canDelete } = await productAccess(async (token) => {
    const id = await productId(params);
    return Promise.all([getProduct(token, id), listCatalogRefs(token), listOptionTypeRefs(token)]);
  });
  const [product, refs, optionTypes] = data;
  // Just created, but its first prices were not saved (see ProductEditor): say so once.
  const flags = await searchParams;
  const pricesFailed = flags.prices === "failed";
  const imagesFailed = flags.images === "failed";

  return (
    <div data-page="themed" className="animate-page-in mx-auto max-w-6xl space-y-5">
      <SectionHeader
        icon={Package}
        title={product.name_ar}
        back={<BackLink list="/admin/products" label={t("back")} />}
        meta={<StoreStateBadge product={product} />}
        actions={
          <>
            <DuplicateProduct id={product.id} />
            {/* Owner only, and only a product no order has: the others cannot be deleted anyway (409). */}
            {canDelete && !product.has_orders ? <ProductMoreMenu id={product.id} name={product.name_ar ?? ""} /> : null}
          </>
        }
      />

      {pricesFailed ? (
        <p role="alert" className="rounded-xl bg-warning-soft px-4 py-3 text-sm/6 font-medium text-warning">
          {t("edit.pricesFailed")}
        </p>
      ) : null}
      {imagesFailed ? (
        <p role="alert" className="rounded-xl bg-warning-soft px-4 py-3 text-sm/6 font-medium text-warning">
          {t("edit.imagesFailed")}
        </p>
      ) : null}

      <FreshOnVisit>
        <ProductEditor product={product} categories={refs.categories} brands={refs.brands} optionTypes={optionTypes} canPrices={canPrices} />
      </FreshOnVisit>
    </div>
  );
}
