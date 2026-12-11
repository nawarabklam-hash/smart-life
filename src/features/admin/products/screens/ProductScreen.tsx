import { Layers } from "lucide-react";
import { BackLink } from "@/components/admin/BackLink";
import { adminT } from "@/features/admin/i18n";
import { DeleteProduct } from "../components/DeleteProduct";
import { DuplicateProduct } from "../components/DuplicateProduct";
import { OptionsEditor } from "../components/OptionsEditor";
import { ProductForm } from "../components/ProductForm";
import { VisibilitySwitch } from "../components/ProductSwitches";
import { PublishStatus } from "../components/PublishStatus";
import { VariantsEditor } from "../components/VariantsEditor";
import { productAccess, productId } from "../load";
import { getProduct, listCatalogRefs, listOptionTypeRefs } from "../services";

/**
 * /admin/products/{id} (SRS §6.5): what keeps it out of the store, visibility, "copy the product",
 * delete (owner only, a product no order has), its options and variants with prices, then its form.
 * Pictures come in the next step of the panel.
 */
export async function ProductScreen({ params }: { params: Promise<{ id: string }> }) {
  const t = adminT("Products");
  const { token, canPrices, canDelete } = await productAccess();
  const id = await productId(params);
  const [product, refs, optionTypes] = await Promise.all([getProduct(token, id), listCatalogRefs(token), listOptionTypeRefs(token)]);

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <header className="space-y-3">
        <BackLink list="/admin/products" label={t("back")} />
        <h1 className="text-2xl/8 font-semibold">{product.name_ar}</h1>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <VisibilitySwitch id={product.id} name={product.name_ar ?? ""} visible={product.is_visible} />
          <div className="flex flex-wrap items-start gap-2 sm:ms-auto">
            <DuplicateProduct id={product.id} />
            {/* Owner only, and only a product no order has: the others cannot be deleted anyway (409). */}
            {canDelete && !product.has_orders ? <DeleteProduct id={product.id} name={product.name_ar ?? ""} /> : null}
          </div>
        </div>
      </header>

      <PublishStatus product={product} />

      <OptionsEditor product={product} types={optionTypes} />
      <VariantsEditor product={product} canPrices={canPrices} />

      <div className="flex items-start gap-3 rounded-xl bg-muted/60 px-4 py-3">
        <Layers className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden />
        <p className="text-sm/6">
          <span className="block font-semibold">{t("later.title")}</span>
          <span className="text-soft-foreground">{t("later.text")}</span>
        </p>
      </div>

      <ProductForm product={product} categories={refs.categories} brands={refs.brands} canPrices={canPrices} />
    </div>
  );
}
