import { LayoutDashboard } from "lucide-react";
import { PageHeader } from "@/components/admin/PageHeader";
import { getAdminToken, requireAdmin } from "@/features/admin/auth/session";
import { adminT } from "@/features/admin/i18n";
import { isApiError } from "@/lib/api/errors";
import { GlobalSearch } from "../components/GlobalSearch";
import { PendingCards } from "../components/PendingCards";
import { RecentOrders } from "../components/RecentOrders";
import { SalesCard } from "../components/SalesCard";
import { TopProductsCard } from "../components/TopProductsCard";
import { parsePeriod, type PeriodQuery } from "../schemas";
import { getDashboard, listRecentOrders, type Dashboard } from "../services";

type SearchParams = Record<string, string | string[] | undefined>;

/**
 * Admin home (SRS §6.2), owner's design: "what needs action" cards and the five newest orders for
 * everyone; sales and best sellers for the owner only.
 * Per request (token, search params), rendered inside the panel's <Suspense> (loading.tsx).
 */
export async function DashboardScreen({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const t = adminT("Dashboard");
  const user = await requireAdmin();
  const token = await getAdminToken();
  if (!token) return null; // requireAdmin already redirected; keeps the type narrow.

  const period = parsePeriod(await searchParams);
  const [{ dashboard, rangeError }, recent] = await Promise.all([loadDashboard(token, period), listRecentOrders(token)]);

  return (
    <div data-page="themed" className="animate-page-in space-y-6">
      <PageHeader icon={LayoutDashboard} tone="blue" title={t("title")} description={t("welcome", { name: user.name })} />

      <GlobalSearch abilities={user.abilities} />

      <PendingCards pending={dashboard.pending} />

      {/* Owner only. Side by side from lg: sales on the start side, best sellers beside it. */}
      {dashboard.sales ? (
        <div className="stagger grid items-start gap-5 lg:grid-cols-2">
          <SalesCard sales={dashboard.sales} current={period} rangeError={rangeError} />
          <TopProductsCard products={dashboard.sales.top_products ?? []} />
        </div>
      ) : null}

      <RecentOrders orders={recent} />
    </div>
  );
}

/**
 * A custom range the server rejects (VALIDATION_FAILED: "to" before "from", over 366 days) shows
 * the server's message, and the figures fall back to the default month so the page still works.
 */
async function loadDashboard(
  token: string,
  period: PeriodQuery,
): Promise<{ dashboard: Dashboard; rangeError?: string }> {
  try {
    return { dashboard: await getDashboard(token, period) };
  } catch (error) {
    if (period.period !== "custom" || !isApiError(error) || error.code !== "VALIDATION_FAILED") throw error;
    const rangeError = Object.values(error.fieldErrors).flat()[0] ?? error.message;
    return { dashboard: await getDashboard(token, { period: "month" }), rangeError };
  }
}
