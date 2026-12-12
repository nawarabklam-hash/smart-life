import { BackLink } from "@/components/admin/BackLink";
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
    <div className="mx-auto max-w-3xl space-y-5">
      <header className="space-y-3">
        <BackLink list={pagesHref} label={t("back")} />
        <h1 className="text-2xl/8 font-semibold">{page.title_ar || t(`default.${key}`)}</h1>
      </header>
      <PageForm page={page} pageKey={key} />
    </div>
  );
}
