import Link from "next/link";
import { Plus, TicketPercent } from "lucide-react";
import { ListPagination } from "@/components/admin/ListPagination";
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

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-baseline gap-3">
          <h1 className="text-2xl/8 font-semibold">{t("title")}</h1>
          <p className="text-sm text-soft-foreground">{t("count", { count: coupons.meta.total })}</p>
        </div>
        <Link href="/admin/coupons/new" className={cn(buttonVariants(), "h-10 gap-1.5 rounded-lg px-4")}>
          <Plus className="size-4.5" aria-hidden />
          {t("new")}
        </Link>
      </header>

      <CouponsFilters key={JSON.stringify({ ...query, page: undefined })} query={query} />

      {coupons.data.length === 0 ? (
        <div className="flex flex-col items-center rounded-xl bg-muted/60 px-4 py-12 text-center">
          <TicketPercent className="size-8 text-muted-foreground" aria-hidden />
          <p className="mt-3 text-soft-foreground">{filtered ? t("emptyFiltered") : t("empty")}</p>
        </div>
      ) : (
        <CouponsTable coupons={coupons.data} />
      )}

      <ListPagination meta={coupons.meta} href={(page) => couponsHref({ ...query, page })} />
    </div>
  );
}
