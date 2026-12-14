import { Tag } from "lucide-react";
import { BackLink } from "@/components/admin/BackLink";
import { FreshOnVisit } from "@/components/admin/FreshOnVisit";
import { PageHeader } from "@/components/admin/PageHeader";
import { adminT } from "@/features/admin/i18n";
import { env } from "@/lib/env";
import { BrandForm } from "../components/BrandForm";
import { brandAccess } from "../load";

/** /admin/brands/new (SRS §6.6). */
export async function NewBrandScreen() {
  const t = adminT("Brands");
  await brandAccess();

  return (
    <div data-page="themed" className="animate-page-in mx-auto max-w-3xl space-y-5">
      <PageHeader icon={Tag} tone="violet" title={t("new")} back={<BackLink list="/admin/brands" label={t("back")} />} />
      <FreshOnVisit>
        <BrandForm siteUrl={env.NEXT_PUBLIC_SITE_URL} />
      </FreshOnVisit>
    </div>
  );
}
