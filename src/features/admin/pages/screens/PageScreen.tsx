import { FileText } from "lucide-react";
import { BackLink } from "@/components/admin/BackLink";
import { SectionHeader } from "@/components/admin/SectionHeader";
import { adminT } from "@/features/admin/i18n";
import { PageForm } from "../components/PageForm";
import { pageKey, pagesToken } from "../load";
import { pagesHref } from "../schemas";
import { getPage } from "../services";

/** /admin/content/pages/{key} (SRS §6.11): edit one static page. */
export async function PageScreen({ params }: { params: Promise<{ key: string }> }) {
  const t = adminT("Pages");
  const token = await pagesToken();
  const key = await pageKey(params);
  const page = await getPage(token, key);

  return (
    <div data-page="themed" className="animate-page-in mx-auto max-w-3xl space-y-5">
      <SectionHeader icon={FileText} title={page.title_ar || t(`default.${key}`)} back={<BackLink list={pagesHref} label={t("back")} />} />
      <PageForm page={page} pageKey={key} />
    </div>
  );
}
