import { SectionHeader } from "@/components/admin/SectionHeader";
import { getAdminToken, requireAdmin } from "@/features/admin/auth/session";
import { adminT } from "@/features/admin/i18n";
import { isApiError } from "@/lib/api/errors";
import { PendingCards } from "../components/PendingCards";
import { RecentOrders } from "../components/RecentOrders";
import { SalesOverview, type DeliveredCounts } from "../components/SalesOverview";
import { TopProductsCard } from "../components/TopProductsCard";
import { parsePeriod, type PeriodQuery } from "../schemas";
import { getDashboard, listRecentOrders, statusCounts, type Dashboard } from "../services";

type SearchParams = Record<string, string | string[] | undefined>;

/**
 * Admin home (SRS §6.2), owner's design: "what needs action" cards and the five newest orders for
 * everyone; sales and best sellers for the owner only.
 * Per request (token, search params), rendered inside the panel's <Suspense> (loading.tsx).
 */
export async function DashboardScreen({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const t = adminT("Dashboard");
  const [token, params] = await Promise.all([getAdminToken(), searchParams]);
  if (!token) {
    await requireAdmin(); // redirects to login
    return null;
  }

  // Asked for together with the session check, one wait instead of two. Nothing is drawn before the
  // check passes, and a failed call counts only after it, so an ended session still goes to login.
  const period = parsePeriod(params);
  const data = Promise.all([loadDashboard(token, period), listRecentOrders(token)]);
  data.catch(() => undefined);
  await requireAdmin();
  const [{ dashboard, rangeError }, recent] = await data;

  return (
    <div data-page="themed" className="animate-page-in space-y-6">
      <SectionHeader title={t("title")} />

      {/* Owner only: the period and its figures, first thing on the page (owner's design). */}
      {dashboard.sales ? (
        <SalesOverview sales={dashboard.sales} current={period} rangeError={rangeError} delivered={deliveredCounts(token, dashboard.sales)} />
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
 * The delivered orders of the period and of the period before (the API's own `previous` range), for
 * their card and its change. Everything else of the comparison comes in `sales.previous` (REQ8).
 * Null when they cannot be read: one card says so, the rest of the page still shows.
 */
async function deliveredCounts(token: string, sales: NonNullable<Dashboard["sales"]>): Promise<DeliveredCounts | null> {
  if (!sales.from || !sales.to) return null;
  const previous = sales.previous;
  try {
    const [now, before] = await Promise.all([
      statusCounts(token, sales.from, sales.to),
      previous ? statusCounts(token, previous.from, previous.to) : null,
    ]);
    return { now: now.DELIVERED ?? 0, before: before ? (before.DELIVERED ?? 0) : null };
  } catch {
    return null;
  }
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
