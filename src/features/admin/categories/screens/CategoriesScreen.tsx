import Link from "next/link";
import { FolderTree, Plus } from "lucide-react";
import { EmptyState } from "@/components/admin/EmptyState";
import { PageHeader } from "@/components/admin/PageHeader";
import { buttonVariants } from "@/components/admin/ui/button";
import { adminT } from "@/features/admin/i18n";
import { cn } from "@/lib/utils";
import { CategoryTree } from "../components/CategoryTree";
import { categoryAccess } from "../load";
import { listCategoryTree } from "../services";

/** /admin/categories (SRS §6.6): the two-level tree with product counts, sorted by dragging. */
export async function CategoriesScreen() {
  const t = adminT("Categories");
  const { token } = await categoryAccess();
  const tree = await listCategoryTree(token);
  const total = tree.reduce((sum, top) => sum + 1 + (top.children?.length ?? 0), 0);

  return (
    <div data-page="themed" className="animate-page-in mx-auto max-w-4xl space-y-5">
      <PageHeader
        icon={FolderTree}
        tone="violet"
        title={t("title")}
        description={tree.length > 0 ? t("intro") : undefined}
        meta={<span className="text-sm text-soft-foreground tabular-nums">{t("count", { count: total })}</span>}
        actions={
          <Link href="/admin/categories/new" className={cn(buttonVariants(), "h-10 gap-1.5 rounded-lg px-4")}>
            <Plus className="size-4.5" aria-hidden />
            {t("new")}
          </Link>
        }
      />

      {tree.length === 0 ? <EmptyState icon={FolderTree} tone="violet" title={t("empty")} /> : <CategoryTree tree={tree} />}
    </div>
  );
}
