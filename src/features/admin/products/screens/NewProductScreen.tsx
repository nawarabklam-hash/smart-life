import { BackLink } from "@/components/admin/BackLink";
import { FreshOnVisit } from "@/components/admin/FreshOnVisit";
import { adminT } from "@/features/admin/i18n";
import { ProductForm } from "../components/ProductForm";
import { productAccess } from "../load";
import { listCatalogRefs } from "../services";

/** /admin/products/new (SRS §6.5). The product starts hidden; its page opens after creating. */
export async function NewProductScreen() {
  const t = adminT("Products");
  const { token, canPrices } = await productAccess();
  const { categories, brands } = await listCatalogRefs(token);

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <header className="space-y-3">
        <BackLink list="/admin/products" label={t("back")} />
        <h1 className="text-2xl/8 font-semibold">{t("new")}</h1>
        <p className="text-sm/6 text-soft-foreground">{t("newIntro")}</p>
      </header>
      <FreshOnVisit>
        <ProductForm categories={categories} brands={brands} canPrices={canPrices} />
      </FreshOnVisit>
    </div>
  );
}
