import Link from "next/link";
import { Plus, TicketPercent } from "lucide-react";
import { EmptyState } from "@/components/admin/EmptyState";
import { ListPagination } from "@/components/admin/ListPagination";
import { PageHeader } from "@/components/admin/PageHeader";
import { buttonVariants } from "@/components/admin/ui/button";
import { adminT } from "@/features/admin/i18n";
import { cn } from "@/lib/utils";
import { CouponsFilters } from "../components/CouponsFilters";
import { CouponsTable } from "../components/CouponsTable";
import { couponsToken } from "../load";
import { couponsHref, parseCouponsQuery } from "../schemas";
import { listCoupons } from "../services";

type SearchParams = Record<string, string | string[] | undefined>;

/** /admin/coupons (SRS §6.9): the owner's coupons, with search, status filter and pages. */
export async function CouponsScreen({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const t = adminT("Coupons");
  const token = await couponsToken();
  const query = parseCouponsQuery(await searchParams);
  const coupons = await listCoupons(token, query);
  const filtered = Boolean(query.q) || query.is_active !== undefined;
  // One moment for the whole list, so the server's and the browser's "ended" badges agree.
  const now = new Date().toISOString();
  const newButton = (
    <Link href="/admin/coupons/new" className={cn(buttonVariants(), "h-10 gap-1.5 rounded-lg px-4")}>
      <Plus className="size-4.5" aria-hidden />
      {t("new")}
    </Link>
  );

  return (
    <div data-page="themed" className="animate-page-in space-y-5">
      <PageHeader
        icon={TicketPercent}
        tone="amber"
        title={t("title")}
        description={t("intro")}
        meta={<span className="text-sm text-soft-foreground tabular-nums">{t("count", { count: coupons.meta.total })}</span>}
        actions={newButton}
      />

      <CouponsFilters key={JSON.stringify({ ...query, page: undefined })} query={query} />

      {coupons.data.length === 0 ? (
        <EmptyState
          icon={TicketPercent}
          tone="amber"
          title={filtered ? t("emptyFilteredTitle") : t("emptyTitle")}
          text={filtered ? t("emptyFiltered") : t("empty")}
          action={filtered ? undefined : newButton}
        />
      ) : (
        <CouponsTable coupons={coupons.data} now={now} />
      )}

      <ListPagination meta={coupons.meta} href={(page) => couponsHref({ ...query, page })} />
    </div>
  );
}
