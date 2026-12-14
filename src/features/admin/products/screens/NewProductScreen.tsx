import { Package } from "lucide-react";
import { BackLink } from "@/components/admin/BackLink";
import { SectionHeader } from "@/components/admin/SectionHeader";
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
    <div data-page="themed" className="animate-page-in mx-auto max-w-6xl space-y-5">
      <SectionHeader icon={Package} title={t("new")} back={<BackLink list="/admin/products" label={t("back")} />} />
      <FreshOnVisit>
        <ProductEditor categories={categories} brands={brands} optionTypes={[]} canPrices={canPrices} />
      </FreshOnVisit>
    </div>
  );
}
