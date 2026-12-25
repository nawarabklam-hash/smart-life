import { FolderTree } from "lucide-react";
import { BackLink } from "@/components/admin/BackLink";
import { SectionHeader } from "@/components/admin/SectionHeader";
import { FreshOnVisit } from "@/components/admin/FreshOnVisit";
import { adminT } from "@/features/admin/i18n";
import { CategoryForm } from "../components/CategoryForm";
import { categoryAccess } from "../load";
import { parentChoices } from "../schemas";
import { listCategoryTree } from "../services";

type SearchParams = Record<string, string | string[] | undefined>;

/** /admin/categories/new (SRS §6.6). `?parent=` (from "add a sub-category" in the tree) picks the parent. */
export async function NewCategoryScreen({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const t = adminT("Categories");
  const { data: tree, canPrices } = await categoryAccess(listCategoryTree);
  const parentParam = (await searchParams).parent;
  const parent = tree.find((top) => String(top.id) === (Array.isArray(parentParam) ? parentParam[0] : parentParam));

  return (
    <div data-page="themed" className="animate-page-in mx-auto max-w-3xl space-y-5">
      <SectionHeader
        icon={FolderTree}
        title={parent ? t("newChild", { parent: parent.name_ar ?? "" }) : t("new")}
        back={<BackLink list="/admin/categories" label={t("back")} />}
      />
      {/* Keyed by the parent too: "add a sub-category" under another parent only changes the URL's query. */}
      <FreshOnVisit>
        <CategoryForm key={parent?.id ?? "top"} parents={parentChoices(tree)} fixedParentId={parent?.id} canPrices={canPrices} />
      </FreshOnVisit>
    </div>
  );
}
