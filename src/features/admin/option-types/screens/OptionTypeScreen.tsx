import { BackLink } from "@/components/admin/BackLink";
import { adminT } from "@/features/admin/i18n";
import { DeleteOptionType } from "../components/DeleteOptionType";
import { OptionTypeForm } from "../components/OptionTypeForm";
import { ValuesManager } from "../components/ValuesManager";
import { optionTypeAccess, optionTypeId } from "../load";
import { typeUnused } from "../schemas";
import { getOptionType } from "../services";

/**
 * /admin/option-types/{id} (SRS §6.6): the type's values first (the daily work), then its names and
 * display. The owner may delete a type no product uses.
 */
export async function OptionTypeScreen({ params }: { params: Promise<{ id: string }> }) {
  const t = adminT("OptionTypes");
  const { token, canDelete } = await optionTypeAccess();
  const type = await getOptionType(token, await optionTypeId(params));

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <header className="space-y-3">
        <BackLink list="/admin/option-types" label={t("back")} />
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <h1 className="text-2xl/8 font-semibold">{type.name_ar}</h1>
          <span className="rounded-full bg-muted px-2.5 py-0.5 text-sm font-semibold text-soft-foreground">
            {t(`display.${type.display ?? "button"}`)}
          </span>
          {/* Owner only, and only a type no product uses: the others cannot be deleted anyway (409). */}
          {canDelete && typeUnused(type) ? (
            <div className="flex w-full sm:ms-auto sm:w-auto">
              <DeleteOptionType id={type.id} name={type.name_ar ?? ""} />
            </div>
          ) : null}
        </div>
      </header>
      <ValuesManager type={type} canDelete={canDelete} />
      <OptionTypeForm type={type} />
    </div>
  );
}
