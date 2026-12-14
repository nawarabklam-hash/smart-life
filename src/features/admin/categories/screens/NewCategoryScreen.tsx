import { BackLink } from "@/components/admin/BackLink";
import { FreshOnVisit } from "@/components/admin/FreshOnVisit";
import { adminT } from "@/features/admin/i18n";
import { env } from "@/lib/env";
import { CategoryForm } from "../components/CategoryForm";
import { categoryAccess } from "../load";
import { listCategoryTree } from "../services";

type SearchParams = Record<string, string | string[] | undefined>;

/** /admin/categories/new (SRS §6.6). `?parent=` (from "add a sub-category" in the tree) picks the parent. */
export async function NewCategoryScreen({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const t = adminT("Categories");
  const { token, canPrices } = await categoryAccess();
  const tree = await listCategoryTree(token);
  const parentParam = (await searchParams).parent;
  const parent = tree.find((top) => String(top.id) === (Array.isArray(parentParam) ? parentParam[0] : parentParam));

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <header className="space-y-3">
        <BackLink list="/admin/categories" label={t("back")} />
        <h1 className="text-2xl/8 font-semibold">{parent ? t("newChild", { parent: parent.name_ar ?? "" }) : t("new")}</h1>
      </header>
      {/* Keyed by the parent too: "add a sub-category" under another parent only changes the URL's query. */}
      <FreshOnVisit>
        <CategoryForm key={parent?.id ?? "top"} tree={tree} parentId={parent?.id} canPrices={canPrices} siteUrl={env.NEXT_PUBLIC_SITE_URL} />
      </FreshOnVisit>
    </div>
  );
}
