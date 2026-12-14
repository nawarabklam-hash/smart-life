import Link from "next/link";
import { Plus, Tag } from "lucide-react";
import { EmptyState } from "@/components/admin/EmptyState";
import { SectionHeader } from "@/components/admin/SectionHeader";
import { buttonVariants } from "@/components/admin/ui/button";
import { adminT } from "@/features/admin/i18n";
import { cn } from "@/lib/utils";
import { BrandsList } from "../components/BrandsList";
import { brandAccess } from "../load";
import { listBrands } from "../services";

/** /admin/brands (SRS §6.6): the brands with their logos, sorted by dragging. */
export async function BrandsScreen() {
  const t = adminT("Brands");
  const { token } = await brandAccess();
  const brands = await listBrands(token);
  const newButton = (
    <Link href="/admin/brands/new" className={cn(buttonVariants(), "h-10 gap-1.5 rounded-lg px-4")}>
      <Plus className="size-4.5" aria-hidden />
      {t("new")}
    </Link>
  );

  return (
    <div data-page="themed" className="animate-page-in mx-auto max-w-3xl space-y-5">
      <SectionHeader
        icon={Tag}
        title={t("title")}
        description={brands.length > 1 ? t("sortHint") : undefined}
        count={t("count", { count: brands.length })}
        actions={brands.length > 0 ? newButton : undefined}
      />

      {brands.length === 0 ? (
        <EmptyState icon={Tag} title={t("emptyTitle")} text={t("empty")} action={newButton} />
      ) : (
        <BrandsList brands={brands} />
      )}
    </div>
  );
}
