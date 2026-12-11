import Link from "next/link";
import { Plus, SwatchBook } from "lucide-react";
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
    <div className="mx-auto max-w-3xl space-y-5">
      <header className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-baseline gap-3">
            <h1 className="text-2xl/8 font-semibold">{t("title")}</h1>
            <p className="text-sm text-soft-foreground">{t("count", { count: types.length })}</p>
          </div>
          <Link href="/admin/option-types/new" className={cn(buttonVariants(), "h-10 gap-1.5 rounded-lg px-4")}>
            <Plus className="size-4.5" aria-hidden />
            {t("new")}
          </Link>
        </div>
        <p className="text-sm text-soft-foreground">
          {t("intro")} {types.length > 1 ? t("sortHint") : null}
        </p>
      </header>

      {types.length === 0 ? (
        <div className="flex flex-col items-center rounded-xl bg-muted/60 px-4 py-12 text-center">
          <SwatchBook className="size-8 text-muted-foreground" aria-hidden />
          <p className="mt-3 text-soft-foreground">{t("empty")}</p>
        </div>
      ) : (
        <OptionTypesList types={types} />
      )}
    </div>
  );
}
