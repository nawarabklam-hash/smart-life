import Link from "next/link";
import { EyeOff, Plus } from "lucide-react";
import { BackLink } from "@/components/admin/BackLink";
import { buttonVariants } from "@/components/admin/ui/button";
import { adminT } from "@/features/admin/i18n";
import { env } from "@/lib/env";
import { cn } from "@/lib/utils";
import { CategoryForm } from "../components/CategoryForm";
import { DeleteCategory } from "../components/DeleteCategory";
import { categoryAccess, categoryId } from "../load";
import { findCategory } from "../schemas";
import { getCategory, listCategoryTree } from "../services";

/** /admin/categories/{id} (SRS §6.6): edit one category; delete it while it is empty (owner only). */
export async function CategoryScreen({ params }: { params: Promise<{ id: string }> }) {
  const t = adminT("Categories");
  const { token, canPrices, canDelete } = await categoryAccess();
  const id = await categoryId(params);
  const [category, tree] = await Promise.all([getCategory(token, id), listCategoryTree(token)]);
  // The tree knows the children and the parent's name; the single category may not carry them.
  const placed = findCategory(tree, id);
  const children = placed?.category.children ?? category.children ?? [];
  const withChildren = { ...category, children };
  const empty = (category.products_count ?? 0) === 0 && children.length === 0;

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <header className="space-y-3">
        <BackLink list="/admin/categories" label={t("back")} />
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <h1 className="text-2xl/8 font-semibold">{category.name_ar}</h1>
          {category.is_visible === false ? (
            <span className="inline-flex h-7 items-center gap-1 rounded-full bg-muted px-3 text-sm/none font-semibold text-soft-foreground">
              <EyeOff className="size-4" aria-hidden />
              {t("hidden")}
            </span>
          ) : null}
          <span className="text-sm text-soft-foreground">{t("products", { count: category.products_count ?? 0 })}</span>
          <div className="flex w-full items-start gap-2 sm:ms-auto sm:w-auto">
            {placed?.parent ? null : (
              <Link
                href={`/admin/categories/new?parent=${category.id}`}
                className={cn(buttonVariants({ variant: "outline" }), "h-10 gap-1.5 rounded-lg px-3")}
              >
                <Plus className="size-4" aria-hidden />
                {t("addChild")}
              </Link>
            )}
            {/* Owner only, and only an empty category: the others cannot be deleted anyway (409). */}
            {canDelete && empty ? <DeleteCategory id={category.id} name={category.name_ar ?? ""} visible={category.is_visible !== false} /> : null}
          </div>
        </div>
        {placed?.parent ? (
          <p className="text-sm text-soft-foreground">
            {t.rich("childOf", {
              parent: () => (
                <Link href={`/admin/categories/${placed.parent?.id}`} className="font-medium text-primary hover:underline">
                  {placed.parent?.name_ar}
                </Link>
              ),
            })}
          </p>
        ) : null}
      </header>
      <CategoryForm category={withChildren} tree={tree} canPrices={canPrices} siteUrl={env.NEXT_PUBLIC_SITE_URL} />
    </div>
  );
}
