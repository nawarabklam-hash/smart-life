import { BackLink } from "@/components/admin/BackLink";
import { FreshOnVisit } from "@/components/admin/FreshOnVisit";
import { adminT } from "@/features/admin/i18n";
import { ProductEditor } from "../components/ProductEditor";
import { productAccess } from "../load";
import { listCatalogRefs } from "../services";

/**
 * /admin/products/new (SRS §6.5): the same page as editing a product (owner's request), empty. Saving
 * creates the product (it starts hidden) with its first price, then opens its page.
 */
export async function NewProductScreen() {
  const t = adminT("Products");
  const { token, canPrices } = await productAccess();
  const { categories, brands } = await listCatalogRefs(token);

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <header className="space-y-2">
        <BackLink list="/admin/products" label={t("back")} />
        <h1 className="text-2xl/8 font-semibold">{t("new")}</h1>
      </header>
      <FreshOnVisit>
        <ProductEditor categories={categories} brands={brands} optionTypes={[]} canPrices={canPrices} />
      </FreshOnVisit>
    </div>
  );
}
