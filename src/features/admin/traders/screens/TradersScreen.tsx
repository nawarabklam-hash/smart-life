import { Store } from "lucide-react";
import { ListPagination } from "@/components/admin/ListPagination";
import { adminT } from "@/features/admin/i18n";
import { TradersSearch } from "../components/TradersSearch";
import { TradersTable } from "../components/TradersTable";
import { TradersTabs } from "../components/TradersTabs";
import { tradersAccess } from "../load";
import { parseTradersQuery, tradersHref } from "../schemas";
import { listTraders } from "../services";

type SearchParams = Record<string, string | string[] | undefined>;

/**
 * /admin/traders (SRS §6.8, the owner's): four tabs by status, pending first and oldest first, with
 * a search inside the tab and pages.
 */
export async function TradersScreen({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const t = adminT("Traders");
  const { token } = await tradersAccess();
  const query = parseTradersQuery(await searchParams);
  const traders = await listTraders(token, query);

  return (
    <div className="space-y-5">
      <header className="flex items-baseline gap-3">
        <h1 className="text-2xl/8 font-semibold">{t("title")}</h1>
        <p className="text-sm text-soft-foreground">{t("count", { count: traders.meta.total })}</p>
      </header>

      <TradersTabs query={query} />
      <TradersSearch key={JSON.stringify(query)} query={query} />

      {traders.data.length === 0 ? (
        <div className="flex flex-col items-center rounded-xl bg-muted/60 px-4 py-12 text-center">
          <Store className="size-8 text-muted-foreground" aria-hidden />
          <p className="mt-3 text-soft-foreground">{query.q ? t("emptyFiltered") : t(`empty.${query.status}`)}</p>
        </div>
      ) : (
        <TradersTable traders={traders.data} status={query.status} />
      )}

      <ListPagination meta={traders.meta} href={(page) => tradersHref({ ...query, page })} />
    </div>
  );
}
