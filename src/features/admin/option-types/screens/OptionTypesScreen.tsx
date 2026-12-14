import Link from "next/link";
import { Plus, SlidersHorizontal } from "lucide-react";
import { EmptyState } from "@/components/admin/EmptyState";
import { PageHeader } from "@/components/admin/PageHeader";
import { buttonVariants } from "@/components/admin/ui/button";
import { adminT } from "@/features/admin/i18n";
import { cn } from "@/lib/utils";
import { OptionTypesList } from "../components/OptionTypesList";
import { optionTypeAccess } from "../load";
import { listOptionTypes } from "../services";

/** /admin/option-types (SRS §6.6): the option types with their values, sorted by dragging. */
export async function OptionTypesScreen() {
  const t = adminT("OptionTypes");
  const { token } = await optionTypeAccess();
  const types = await listOptionTypes(token);

  return (
    <div data-page="themed" className="animate-page-in mx-auto max-w-3xl space-y-5">
      <PageHeader
        icon={SlidersHorizontal}
        tone="violet"
        title={t("title")}
        description={types.length > 0 ? `${t("intro")} ${types.length > 1 ? t("sortHint") : ""}`.trim() : undefined}
        meta={<span className="text-sm text-soft-foreground tabular-nums">{t("count", { count: types.length })}</span>}
        actions={
          <Link href="/admin/option-types/new" className={cn(buttonVariants(), "h-10 gap-1.5 rounded-lg px-4")}>
            <Plus className="size-4.5" aria-hidden />
            {t("new")}
          </Link>
        }
      />

      {types.length === 0 ? <EmptyState icon={SlidersHorizontal} tone="violet" title={t("empty")} /> : <OptionTypesList types={types} />}
    </div>
  );
}
