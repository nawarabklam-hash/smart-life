import Link from "next/link";
import { EyeOff, FolderTree, Plus } from "lucide-react";
import { BackLink } from "@/components/admin/BackLink";
import { Badge } from "@/components/admin/Badge";
import { FreshOnVisit } from "@/components/admin/FreshOnVisit";
import { SectionHeader } from "@/components/admin/SectionHeader";
import { buttonVariants } from "@/components/admin/ui/button";
import { adminT } from "@/features/admin/i18n";
import { cn } from "@/lib/utils";
import { CategoryForm } from "../components/CategoryForm";
import { DeleteCategory } from "../components/DeleteCategory";
import { categoryAccess, categoryId } from "../load";
import { findCategory, parentChoices } from "../schemas";
import { getCategory, listCategoryTree } from "../services";

/** /admin/categories/{id} (SRS §6.6): edit one category; delete it while it is empty (owner only). */
export async function CategoryScreen({ params }: { params: Promise<{ id: string }> }) {
  const t = adminT("Categories");
  const id = await categoryId(params);
  const { data, canPrices, canDelete } = await categoryAccess((token) => Promise.all([getCategory(token, id), listCategoryTree(token)]));
  const [category, tree] = data;
  // The tree knows the children and the parent's name; the single category may not carry them.
  const placed = findCategory(tree, id);
  const children = placed?.category.children ?? category.children ?? [];
  const withChildren = { ...category, children };
  const empty = (category.products_count ?? 0) === 0 && children.length === 0;

  return (
    <div data-page="themed" className="animate-page-in mx-auto max-w-3xl space-y-5">
      <SectionHeader
        icon={FolderTree}
        title={category.name_ar}
        back={<BackLink list="/admin/categories" label={t("back")} />}
        count={t("products", { count: category.products_count ?? 0 })}
        meta={
          category.is_visible === false ? (
            <Badge tone="neutral">
              <EyeOff className="size-3.5" aria-hidden />
              {t("hidden")}
            </Badge>
          ) : null
        }
        description={
          placed?.parent
            ? t.rich("childOf", {
                parent: () => (
                  <Link href={`/admin/categories/${placed.parent?.id}`} className="font-semibold text-sec-btn hover:underline">
                    {placed.parent?.name_ar}
                  </Link>
                ),
              })
            : undefined
        }
        actions={
          <>
            {placed?.parent ? null : (
              <Link
                href={`/admin/categories/new?parent=${category.id}`}
                className={cn(buttonVariants({ variant: "outline" }), "h-10 gap-1.5 rounded-lg bg-card px-3")}
              >
                <Plus className="size-4" aria-hidden />
                {t("addChild")}
              </Link>
            )}
            {/* Owner only, and only an empty category: the others cannot be deleted anyway (409). */}
            {canDelete && empty ? <DeleteCategory id={category.id} name={category.name_ar ?? ""} visible={category.is_visible !== false} /> : null}
          </>
        }
      />
      <FreshOnVisit>
        <CategoryForm category={withChildren} parents={parentChoices(tree, withChildren)} canPrices={canPrices} />
      </FreshOnVisit>
    </div>
  );
}
