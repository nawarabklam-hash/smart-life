import { SlidersHorizontal } from "lucide-react";
import { BackLink } from "@/components/admin/BackLink";
import { FreshOnVisit } from "@/components/admin/FreshOnVisit";
import { SectionHeader } from "@/components/admin/SectionHeader";
import { requireAbility } from "@/features/admin/auth/session";
import { adminT } from "@/features/admin/i18n";
import { OptionTypeForm } from "../components/OptionTypeForm";

/** /admin/option-types/new (SRS §6.6): names, display and the first values, sent together on "create". */
export async function NewOptionTypeScreen() {
  const t = adminT("OptionTypes");
  await requireAbility("catalog.manage");

  return (
    <div data-page="themed" className="animate-page-in mx-auto max-w-3xl space-y-5">
      <SectionHeader
        icon={SlidersHorizontal}
        title={t("new")}
        back={<BackLink list="/admin/option-types" label={t("back")} />}
      />
      <FreshOnVisit>
        <OptionTypeForm />
      </FreshOnVisit>
    </div>
  );
}
