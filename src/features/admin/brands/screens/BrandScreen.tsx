import Link from "next/link";
import { EyeOff, Tag } from "lucide-react";
import { BackLink } from "@/components/admin/BackLink";
import { Badge } from "@/components/admin/Badge";
import { FreshOnVisit } from "@/components/admin/FreshOnVisit";
import { SectionHeader } from "@/components/admin/SectionHeader";
import { adminT } from "@/features/admin/i18n";
import { BrandForm } from "../components/BrandForm";
import { DeleteBrandCard } from "../components/DeleteBrand";
import { brandAccess, brandId } from "../load";
import { brandProductsHref } from "../schemas";
import { getBrand } from "../services";

/**
 * /admin/brands/{id} (SRS §6.6): edit one brand. The owner gets a last card to delete it; the server
 * deletes only a brand no product uses (409 IN_USE), so with products the card says so instead.
 */
export async function BrandScreen({ params }: { params: Promise<{ id: string }> }) {
  const t = adminT("Brands");
  const id = await brandId(params);
  const { data: brand, canDelete } = await brandAccess((token) => getBrand(token, id));
  const count = brand.products_count ?? 0;

  return (
    <div data-page="themed" className="animate-page-in mx-auto max-w-3xl space-y-5">
      <SectionHeader
        icon={Tag}
        title={brand.name_ar}
        back={<BackLink list="/admin/brands" label={t("back")} />}
        meta={
          <>
            {brand.is_visible === false ? (
              <Badge tone="neutral">
                <EyeOff className="size-3.5" aria-hidden />
                {t("hidden")}
              </Badge>
            ) : null}
            {count > 0 ? (
              <Link href={brandProductsHref(brand.id)} className="text-sm font-medium text-primary tabular-nums hover:underline">
                {t("products", { count })}
              </Link>
            ) : (
              <span className="text-sm text-soft-foreground">{t("emptyBrand")}</span>
            )}
          </>
        }
      />
      <FreshOnVisit>
        <BrandForm brand={brand} />
      </FreshOnVisit>
      {canDelete ? <DeleteBrandCard id={brand.id} name={brand.name_ar ?? ""} productsCount={count} /> : null}
    </div>
  );
}
