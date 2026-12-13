import { LayoutDashboard } from "lucide-react";
import { PageHeader } from "@/components/admin/PageHeader";
import { getAdminToken, requireAdmin } from "@/features/admin/auth/session";
import { adminT } from "@/features/admin/i18n";
import { isApiError } from "@/lib/api/errors";
import { PendingCards } from "../components/PendingCards";
import { RecentOrders } from "../components/RecentOrders";
import { SalesOverview, type SalesComparison } from "../components/SalesOverview";
import { TopProductsCard } from "../components/TopProductsCard";
import { parsePeriod, previousRange, type PeriodQuery } from "../schemas";
import { countOrders, getDashboard, listRecentOrders, type Dashboard } from "../services";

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
  const comparison = dashboard.sales ? await compare(token, dashboard.sales) : undefined;

  return (
    <div data-page="themed" className="animate-page-in space-y-6">
      <PageHeader icon={LayoutDashboard} tone="blue" title={t("title")} description={t("welcome", { name: user.name })} />

      {/* Owner only: the period and its figures, first thing on the page (owner's design). */}
      {dashboard.sales && comparison ? (
        <SalesOverview sales={dashboard.sales} current={period} rangeError={rangeError} comparison={comparison} />
      ) : null}

      <PendingCards pending={dashboard.pending} />

      <div className="grid items-start gap-5 lg:grid-cols-2">
        {dashboard.sales ? <TopProductsCard products={dashboard.sales.top_products ?? []} /> : null}
        <div className={dashboard.sales ? undefined : "lg:col-span-2"}>
          <RecentOrders orders={recent} />
        </div>
      </div>
    </div>
  );
}

/**
 * The period's delivered orders and the same figures for the same number of days before, for the
 * change badges. Counts only, all from the API. If the period has no dates, no comparison.
 */
async function compare(token: string, sales: NonNullable<Dashboard["sales"]>): Promise<SalesComparison> {
  if (!sales.from || !sales.to) return { previous: null, delivered: 0 };
  const before = previousRange(sales.from, sales.to);
  const [delivered, previousDashboard, previousDelivered] = await Promise.all([
    countOrders(token, ["DELIVERED"], sales.from, sales.to),
    getDashboard(token, { period: "custom", ...before }),
    countOrders(token, ["DELIVERED"], before.from, before.to),
  ]);
  return {
    delivered,
    previous: { ...before, orders: previousDashboard.sales?.orders_count ?? 0, delivered: previousDelivered },
  };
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
