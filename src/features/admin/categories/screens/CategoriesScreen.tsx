import Link from "next/link";
import { FolderTree, Plus } from "lucide-react";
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

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <header className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl/8 font-semibold">{t("title")}</h1>
          <Link href="/admin/categories/new" className={cn(buttonVariants(), "h-10 gap-1.5 rounded-lg px-4")}>
            <Plus className="size-4.5" aria-hidden />
            {t("new")}
          </Link>
        </div>
        {tree.length > 0 ? <p className="text-sm text-soft-foreground">{t("sortHint")}</p> : null}
      </header>

      {tree.length === 0 ? (
        <div className="flex flex-col items-center rounded-xl bg-muted/60 px-4 py-12 text-center">
          <FolderTree className="size-8 text-muted-foreground" aria-hidden />
          <p className="mt-3 text-soft-foreground">{t("empty")}</p>
        </div>
      ) : (
        <CategoryTree tree={tree} />
      )}
    </div>
  );
}
