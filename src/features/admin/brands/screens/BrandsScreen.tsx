import Link from "next/link";
import { Plus, Tags } from "lucide-react";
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

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <header className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-baseline gap-3">
            <h1 className="text-2xl/8 font-semibold">{t("title")}</h1>
            <p className="text-sm text-soft-foreground">{t("count", { count: brands.length })}</p>
          </div>
          <Link href="/admin/brands/new" className={cn(buttonVariants(), "h-10 gap-1.5 rounded-lg px-4")}>
            <Plus className="size-4.5" aria-hidden />
            {t("new")}
          </Link>
        </div>
        {brands.length > 1 ? <p className="text-sm text-soft-foreground">{t("sortHint")}</p> : null}
      </header>

      {brands.length === 0 ? (
        <div className="flex flex-col items-center rounded-xl bg-muted/60 px-4 py-12 text-center">
          <Tags className="size-8 text-muted-foreground" aria-hidden />
          <p className="mt-3 text-soft-foreground">{t("empty")}</p>
        </div>
      ) : (
        <BrandsList brands={brands} />
      )}
    </div>
  );
}
