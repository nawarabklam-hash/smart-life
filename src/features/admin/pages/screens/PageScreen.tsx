import { ExternalLink, FileBadge, Phone, ShieldCheck, Store } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { BackLink } from "@/components/admin/BackLink";
import { FreshOnVisit } from "@/components/admin/FreshOnVisit";
import { SectionHeader } from "@/components/admin/SectionHeader";
import { buttonVariants } from "@/components/admin/ui/button";
import { adminT } from "@/features/admin/i18n";
import { env } from "@/lib/env";
import { cn } from "@/lib/utils";
import { PageForm } from "../components/PageForm";
import { pageKey, pagesAccess } from "../load";
import { pagesHref, storePagePath, type PageKey } from "../schemas";
import { getPage, getStoreContact } from "../services";

const pageIcons: Record<PageKey, LucideIcon> = { about: Store, contact: Phone, warranty: ShieldCheck, terms: FileBadge };

/**
 * /admin/content/pages/{key} (SRS §6.11): edit one static page. The contact page also loads the
 * store's contact information when the admin may edit it (the owner, settings.manage).
 */
export async function PageScreen({ params }: { params: Promise<{ key: string }> }) {
  const t = adminT("Pages");
  const key = await pageKey(params);
  const { token, data, canContact } = await pagesAccess((token) => getPage(token, key));
  const [page, store] = await Promise.all([data, key === "contact" && canContact ? getStoreContact(token) : null]);
  const path = storePagePath(key);
  const url = `${env.NEXT_PUBLIC_SITE_URL}${path}`;

  return (
    <div data-page="themed" className="animate-page-in mx-auto max-w-6xl space-y-5">
      <SectionHeader
        icon={pageIcons[key]}
        title={page.title_ar || t(`default.${key}`)}
        back={<BackLink list={pagesHref} label={t("back")} />}
        actions={
          <a href={url} target="_blank" rel="noreferrer" className={cn(buttonVariants({ variant: "outline" }), "h-10 gap-1.5 rounded-lg bg-card px-4")}>
            <ExternalLink className="size-4" aria-hidden />
            {t("viewInStore")}
          </a>
        }
      />
      <FreshOnVisit>
        <PageForm page={page} pageKey={key} store={store} />
      </FreshOnVisit>
    </div>
  );
}
