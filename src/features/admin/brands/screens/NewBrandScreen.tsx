import { BackLink } from "@/components/admin/BackLink";
import { FreshOnVisit } from "@/components/admin/FreshOnVisit";
import { adminT } from "@/features/admin/i18n";
import { BrandForm } from "../components/BrandForm";
import { brandAccess } from "../load";

/** /admin/brands/new (SRS §6.6). */
export async function NewBrandScreen() {
  const t = adminT("Brands");
  await brandAccess();

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <header className="space-y-3">
        <BackLink list="/admin/brands" label={t("back")} />
        <h1 className="text-2xl/8 font-semibold">{t("new")}</h1>
      </header>
      <FreshOnVisit>
        <BrandForm />
      </FreshOnVisit>
    </div>
  );
}
