import { SlidersHorizontal } from "lucide-react";
import { BackLink } from "@/components/admin/BackLink";
import { FreshOnVisit } from "@/components/admin/FreshOnVisit";
import { PageHeader } from "@/components/admin/PageHeader";
import { adminT } from "@/features/admin/i18n";
import { OptionTypeForm } from "../components/OptionTypeForm";
import { optionTypeAccess } from "../load";

/** /admin/option-types/new (SRS §6.6): names, display and the first values, sent together on "create". */
export async function NewOptionTypeScreen() {
  const t = adminT("OptionTypes");
  await optionTypeAccess();

  return (
    <div data-page="themed" className="animate-page-in mx-auto max-w-3xl space-y-5">
      <PageHeader
        icon={SlidersHorizontal}
        tone="violet"
        title={t("new")}
        back={<BackLink list="/admin/option-types" label={t("back")} />}
      />
      <FreshOnVisit>
        <OptionTypeForm />
      </FreshOnVisit>
    </div>
  );
}
