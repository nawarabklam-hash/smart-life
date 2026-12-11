import { EyeOff } from "lucide-react";
import { BackLink } from "@/components/admin/BackLink";
import { adminT } from "@/features/admin/i18n";
import { BrandForm } from "../components/BrandForm";
import { BrandLogo } from "../components/BrandLogo";
import { DeleteBrand } from "../components/DeleteBrand";
import { brandAccess, brandId } from "../load";
import { getBrand } from "../services";

/** /admin/brands/{id} (SRS §6.6): edit one brand; delete it while no product uses it (owner only). */
export async function BrandScreen({ params }: { params: Promise<{ id: string }> }) {
  const t = adminT("Brands");
  const { token, canDelete } = await brandAccess();
  const brand = await getBrand(token, await brandId(params));

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <header className="space-y-3">
        <BackLink list="/admin/brands" label={t("back")} />
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <BrandLogo logo={brand.logo} className="h-12 w-20" />
          <h1 className="text-2xl/8 font-semibold">{brand.name_ar}</h1>
          {brand.is_visible === false ? (
            <span className="inline-flex h-7 items-center gap-1 rounded-full bg-muted px-3 text-sm/none font-semibold text-soft-foreground">
              <EyeOff className="size-4" aria-hidden />
              {t("hidden")}
            </span>
          ) : null}
          <span className="text-sm text-soft-foreground">{t("products", { count: brand.products_count ?? 0 })}</span>
          {/* Owner only, and only a brand no product uses: the others cannot be deleted anyway (409). */}
          {canDelete && (brand.products_count ?? 0) === 0 ? (
            <div className="flex w-full sm:ms-auto sm:w-auto">
              <DeleteBrand id={brand.id} name={brand.name_ar ?? ""} />
            </div>
          ) : null}
        </div>
      </header>
      <BrandForm brand={brand} />
    </div>
  );
}
