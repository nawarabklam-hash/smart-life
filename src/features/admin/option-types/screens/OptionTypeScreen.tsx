import { SlidersHorizontal } from "lucide-react";
import { BackLink } from "@/components/admin/BackLink";
import { FreshOnVisit } from "@/components/admin/FreshOnVisit";
import { SectionHeader } from "@/components/admin/SectionHeader";
import { adminT } from "@/features/admin/i18n";
import { DeleteOptionType } from "../components/DeleteOptionType";
import { OptionTypeForm } from "../components/OptionTypeForm";
import { optionTypeAccess, optionTypeId } from "../load";
import { typeUnused } from "../schemas";
import { getOptionType } from "../services";

/**
 * /admin/option-types/{id} (SRS §6.6): the type's names, display (with a store preview) and values
 * in one form. The owner may delete a type no product uses.
 */
export async function OptionTypeScreen({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const t = adminT("OptionTypes");
  const { data: type, canDelete } = await optionTypeAccess(async (token) => getOptionType(token, await optionTypeId(params)));
  // Just created, but some of its first values were not saved (see OptionTypeForm): say so once.
  const valuesFailed = (await searchParams).values === "failed";

  return (
    <div data-page="themed" className="animate-page-in mx-auto max-w-3xl space-y-5">
      <SectionHeader
        icon={SlidersHorizontal}
        title={type.name_ar}
        back={<BackLink list="/admin/option-types" label={t("back")} />}
        meta={
          <span className="rounded-full bg-muted px-2.5 py-0.5 text-sm font-semibold text-soft-foreground">
            {t(`display.${type.display ?? "button"}`)}
          </span>
        }
        // Owner only, and only a type no product uses: the others cannot be deleted anyway (409).
        actions={canDelete && typeUnused(type) ? <DeleteOptionType id={type.id} name={type.name_ar ?? ""} /> : undefined}
      />

      {valuesFailed ? (
        <p role="alert" className="rounded-xl bg-warning-soft px-4 py-3 text-sm/6 font-medium text-warning">
          {t("valuesFailed")}
        </p>
      ) : null}

      <FreshOnVisit>
        <OptionTypeForm type={type} canDelete={canDelete} />
      </FreshOnVisit>
    </div>
  );
}
