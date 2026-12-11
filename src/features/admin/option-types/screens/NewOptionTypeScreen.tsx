import { BackLink } from "@/components/admin/BackLink";
import { FreshOnVisit } from "@/components/admin/FreshOnVisit";
import { adminT } from "@/features/admin/i18n";
import { OptionTypeForm } from "../components/OptionTypeForm";
import { optionTypeAccess } from "../load";

/** /admin/option-types/new (SRS §6.6). After creating, the type's page opens to add its values. */
export async function NewOptionTypeScreen() {
  const t = adminT("OptionTypes");
  await optionTypeAccess();

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <header className="space-y-3">
        <BackLink list="/admin/option-types" label={t("back")} />
        <h1 className="text-2xl/8 font-semibold">{t("new")}</h1>
      </header>
      <FreshOnVisit>
        <OptionTypeForm />
      </FreshOnVisit>
    </div>
  );
}
